import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '../store';
import { Layout } from '../components/Layout';
import { RichText } from '../components/RichText';
import { ExerciseView } from '../components/ExerciseView';
import { Widget } from '../components/Widgets';
import { LESSONS, lessonById, lessonsOfPhase, ALL_EXERCISES } from '../data/lessons';
import { PHASES, SKILLS, phaseById } from '../data/curriculum';
import { MISSIONS } from '../data/missions';
import { REMEDIATION } from '../data/remediation';
import { SECTION_LABELS, type Lesson } from '../types';
import { lessonLock, recommendations, overallLevel, weekMinutes, dueReviews, mastery, MASTERY_UNLOCK, needsReinforcement } from '../engine/adaptive';
import { navigate } from '../router';

function lessonProgress(lesson: Lesson, solved: Record<string, unknown>) {
  const exs = lesson.sections.flatMap((s) => s.exercises ?? []);
  const done = exs.filter((e) => solved[e.id]).length;
  return { done, total: exs.length };
}

export function Home() {
  const { progress } = useStore();
  const recs = recommendations(progress, LESSONS, MISSIONS);
  const lvl = overallLevel(progress);
  const week = weekMinutes(progress);
  const lessonsDone = Object.keys(progress.lessonsDone).length;
  return (
    <Layout title="Inicio">
      <section className="hero">
        <div className="tag ok" style={{ marginBottom: 10 }}>Nivel actual: {lvl.label}</div>
        <h1>Bienvenida/o a tu academia de ciberseguridad</h1>
        <p className="lead">Empezamos desde cero: qué es un computador, cómo se usa una terminal, cómo se programa y cómo se comunican las redes. Después, cómo fallan los sistemas y cómo protegerlos — siempre en laboratorios propios y autorizados.</p>
        <div className="row" style={{ marginTop: 16 }}>
          <a className="btn primary" href={`#${recs[0]?.route ?? '/ruta'}`}>{recs[0] ? 'Continuar: ' + recs[0].title : 'Ver mi ruta'}</a>
          <a className="btn" href="#/ruta">Ver la ruta completa</a>
        </div>
      </section>

      <div className="grid c4">
        <div className="card"><div className="stat-label">Lecciones completadas</div><div className="stat">{lessonsDone}/{LESSONS.length}</div></div>
        <div className="card"><div className="stat-label">Ejercicios resueltos</div><div className="stat">{Object.keys(progress.solved).length}</div></div>
        <div className="card"><div className="stat-label">Misiones</div><div className="stat">{Object.keys(progress.missionsDone).length}/{MISSIONS.length}</div></div>
        <div className="card"><div className="stat-label">Esta semana</div><div className="stat">{week} min</div><div className="progress-bar" style={{ marginTop: 6 }}><div style={{ width: `${Math.min(100, (week / progress.weeklyGoalMinutes) * 100)}%` }} /></div></div>
      </div>

      <h2>Recomendaciones para hoy</h2>
      <div className="grid c2">
        {recs.map((r, i) => (
          <a key={i} href={`#${r.route}`} className="card" style={{ color: 'inherit', textDecoration: 'none' }}>
            <div className="tag" style={{ marginBottom: 8 }}>{{ diagnostic: 'Diagnóstico', reinforce: 'Refuerzo', review: 'Repaso', lesson: 'Lección', mission: 'Misión', goal: 'Objetivo' }[r.kind]}</div>
            <h3 style={{ margin: '0 0 4px' }}>{r.title}</h3>
            <div className="muted small">{r.detail}</div>
          </a>
        ))}
      </div>

      <h2>Cómo funciona esta academia</h2>
      <div className="grid c3">
        <div className="card flat"><h3>1. Entiende</h3><p className="muted small">Cada concepto sigue 14 pasos: qué es, para qué sirve, por qué existe, analogía, visual, explicación técnica, ejemplo, demostración, práctica guiada e independiente, corrección, aplicación en seguridad y evaluación.</p></div>
        <div className="card flat"><h3>2. Practica</h3><p className="muted small">Terminal Linux simulada, Python real aislado en tu navegador, base de datos SQLite de laboratorio, simulador de redes e incidentes con registros sintéticos.</p></div>
        <div className="card flat"><h3>3. Avanza con base</h3><p className="muted small">El sistema mide tu dominio real de cada habilidad. Si te equivocas varias veces en un concepto, te propone refuerzo antes de avanzar a lo que depende de él.</p></div>
      </div>
      <div className="notice" style={{ marginTop: 18 }}>Todo lo que practicas aquí ocurre dentro de la plataforma: la terminal es simulada, Python se ejecuta aislado sin acceso a red ni a tus archivos, y los «ataques» se hacen sobre aplicaciones de laboratorio con datos ficticios. Las técnicas de evaluación de seguridad solo son legítimas con autorización expresa.</div>
    </Layout>
  );
}

export function Roadmap() {
  const { progress } = useStore();
  return (
    <Layout title="Mi ruta de aprendizaje">
      <h1>Mi ruta de aprendizaje</h1>
      <p className="lead">Nueve fases, de cero a avanzado. Cada lección se desbloquea cuando dominas (≥ {Math.round(MASTERY_UNLOCK * 100)} %) sus prerrequisitos. Las fases sin lecciones implementadas muestran su temario planificado.</p>
      {PHASES.map((ph) => {
        const ls = lessonsOfPhase(ph.id);
        const done = ls.filter((l) => progress.lessonsDone[l.id]).length;
        return (
          <section key={ph.id} className="card" style={{ marginTop: 16 }}>
            <div className="spread">
              <h2 style={{ margin: 0 }}>Fase {ph.number} — {ph.title}</h2>
              <span className={`tag ${ls.length ? (done === ls.length ? 'ok' : 'info') : ''}`}>{ls.length ? `${done}/${ls.length} lecciones` : 'Temario planificado'}</span>
            </div>
            <p className="muted small">{ph.why}</p>
            {ls.length > 0 && <div className="grid c3" style={{ marginTop: 8 }}>{ls.map((l) => <LessonCard key={l.id} lesson={l} />)}</div>}
            <details style={{ marginTop: 10 }}>
              <summary className="small muted" style={{ cursor: 'pointer' }}>Temario completo de la fase ({ph.syllabus.length} temas)</summary>
              <div className="row" style={{ marginTop: 8 }}>{ph.syllabus.map((s) => <span key={s} className="tag">{s}</span>)}</div>
            </details>
          </section>
        );
      })}
    </Layout>
  );
}

export function LessonCard({ lesson }: { lesson: Lesson }) {
  const { progress } = useStore();
  const lock = lessonLock(progress, lesson);
  const { done, total } = lessonProgress(lesson, progress.solved);
  const complete = !!progress.lessonsDone[lesson.id];
  return (
    <a href={`#/leccion/${lesson.id}`} className="card flat" style={{ color: 'inherit', textDecoration: 'none', opacity: lock.locked ? 0.75 : 1 }}>
      <div className="spread" style={{ marginBottom: 6 }}>
        <span className="small faint">{lesson.module} · {lesson.minutes} min</span>
        {complete ? <span className="tag ok">Completada</span> : lock.locked ? <span className="tag warn">🔒 Bloqueada</span> : <span className="tag info">Disponible</span>}
      </div>
      <h3 style={{ margin: '0 0 4px' }}>{lesson.title}</h3>
      <div className="small muted">{lesson.summary}</div>
      <div className="progress-bar" style={{ marginTop: 10 }}><div style={{ width: `${total ? (done / total) * 100 : 0}%` }} /></div>
      {lock.locked && <div className="small" style={{ marginTop: 6, color: 'var(--warn)' }}>Requiere: {lock.missing.map((m) => `${m.name}${m.reinforcement ? ' (refuerzo)' : ` (${Math.round(m.mastery * 100)}%)`}`).join(', ')}</div>}
    </a>
  );
}

export function Academy({ phaseId }: { phaseId: string }) {
  const ph = phaseById(phaseId);
  if (!ph) return <NotFound />;
  const ls = lessonsOfPhase(ph.id);
  const skills = SKILLS.filter((s) => s.phase === ph.id);
  const { progress } = useStore();
  const extra: Record<string, { label: string; route: string }[]> = {
    f1: [{ label: 'Terminal interactiva', route: '/terminal' }, { label: 'Misión 1: Mi primera terminal', route: '/laboratorios/m1' }, { label: 'Misión 7: Rastro en los registros', route: '/laboratorios/m7' }],
    f2: [{ label: 'Editor de código', route: '/editor' }, { label: 'Misión 2: Mi primer programa', route: '/laboratorios/m2' }, { label: 'Proyecto: Analizador de registros', route: '/proyectos/p-logs' }],
    f3: [{ label: 'Simulador de redes', route: '/redes' }, { label: 'Misión 3: Comprender una red', route: '/laboratorios/m3' }],
    f5: [{ label: 'Misión 5: Corregir una aplicación insegura', route: '/laboratorios/m5' }, { label: 'CTF: La comilla delatora', route: '/ctf' }],
  };
  return (
    <Layout title={ph.title}>
      <div className="hero"><div className="tag">Fase {ph.number}</div><h1 style={{ marginTop: 8 }}>{ph.title}</h1><p className="lead">{ph.why}</p></div>
      {skills.length > 0 && (
        <div className="grid c3">
          {skills.map((s) => { const m = mastery(progress, s.id); return (
            <div key={s.id} className="card flat"><div className="spread"><strong>{s.name}</strong><span className="small">{Math.round(m * 100)}%</span></div><div className="progress-bar" style={{ margin: '6px 0' }}><div style={{ width: `${m * 100}%` }} /></div><div className="small muted">{s.description}</div>{needsReinforcement(progress.skills[s.id]) && <a className="small" href={`#/refuerzo/${s.id}`}>⚠ Necesita refuerzo →</a>}</div>
          ); })}
        </div>
      )}
      <h2>Lecciones</h2>
      {ls.length ? <div className="grid c3">{ls.map((l) => <LessonCard key={l.id} lesson={l} />)}</div> : <div className="notice warn">Las lecciones de esta fase aún no están implementadas. Abajo está el temario planificado y su orden. Se construirán sobre los mismos componentes (lecciones de 14 pasos, laboratorios y validación automática).</div>}
      {extra[ph.id] && (<><h2>Práctica relacionada</h2><div className="row">{extra[ph.id].map((e) => <a key={e.route} className="btn" href={`#${e.route}`}>{e.label}</a>)}</div></>)}
      <h2>Temario de la fase</h2>
      <ol className="rich">{ph.syllabus.map((s) => <li key={s}>{s}</li>)}</ol>
    </Layout>
  );
}

export function LessonPage({ id }: { id: string }) {
  const lesson = lessonById(id);
  const { progress, update, setTutorCtx, openTutor, toast } = useStore();
  const [, force] = useState(0);
  const sectionRefs = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    if (lesson) setTutorCtx({ lessonId: lesson.id, lessonTitle: lesson.title, exercise: undefined, code: undefined });
    return () => setTutorCtx({ lessonId: undefined, lessonTitle: undefined, section: undefined, exercise: undefined });
  }, [lesson, setTutorCtx]);

  // Marca secciones vistas al entrar en pantalla
  useEffect(() => {
    if (!lesson) return;
    const obs = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) {
        const idx = Number((e.target as HTMLElement).dataset.idx);
        const key = `${lesson.id}:${idx}`;
        setTutorCtx({ section: SECTION_LABELS[lesson.sections[idx].kind] });
        update((p) => (p.sectionsSeen[key] ? p : { ...p, sectionsSeen: { ...p.sectionsSeen, [key]: Date.now() } }));
      }
    }, { threshold: 0.4 });
    sectionRefs.current.forEach((el) => el && obs.observe(el));
    return () => obs.disconnect();
  }, [lesson, update, setTutorCtx]);

  if (!lesson) return <NotFound />;
  const lock = lessonLock(progress, lesson);
  const evalIds = lesson.sections.filter((s) => s.kind === 'evaluacion').flatMap((s) => s.exercises ?? []).map((e) => e.id);
  const { done, total } = lessonProgress(lesson, progress.solved);

  const onSolved = () => {
    force((x) => x + 1);
    setTimeout(() => {
      update((p) => {
        if (p.lessonsDone[lesson.id]) return p;
        if (evalIds.every((e) => p.solved[e])) {
          setTimeout(() => toast(`✅ Lección completada: ${lesson.title}`), 0);
          return { ...p, lessonsDone: { ...p.lessonsDone, [lesson.id]: Date.now() } };
        }
        return p;
      });
    }, 50);
  };

  const idx = LESSONS.findIndex((l) => l.id === lesson.id);
  const next = LESSONS[idx + 1];

  return (
    <Layout title={lesson.title}>
      <div className="spread" style={{ marginBottom: 6 }}>
        <span className="small faint">Fase {phaseById(lesson.phase)?.number} · {lesson.module} · {lesson.minutes} min</span>
        <span className="small faint">Ejercicios resueltos: {done}/{total}{progress.lessonsDone[lesson.id] ? ' · ✅ Completada' : ''}</span>
      </div>
      <h1>{lesson.title}</h1>
      <p className="lead">{lesson.summary}</p>
      {lock.locked && (
        <div className="notice warn" style={{ margin: '12px 0' }}>
          <strong>Esta lección depende de conocimientos que aún no dominas:</strong> {lock.missing.map((m) => `${m.name} (${m.reinforcement ? 'errores recientes: necesita refuerzo' : `dominio ${Math.round(m.mastery * 100)}%`})`).join('; ')}.
          <div className="row" style={{ marginTop: 8 }}>
            {lock.missing.map((m) => {
              const l = LESSONS.find((x) => x.skills[0] === m.skill);
              return m.reinforcement ? <a key={m.skill} className="btn small" href={`#/refuerzo/${m.skill}`}>Refuerzo: {m.name}</a> : l ? <a key={m.skill} className="btn small" href={`#/leccion/${l.id}`}>Ir a: {l.title}</a> : null;
            })}
          </div>
          <div className="small muted" style={{ marginTop: 6 }}>Puedes leerla igualmente, pero te recomiendo construir primero la base.</div>
        </div>
      )}
      <div className="explain-bar">
        <button className="btn" type="button" onClick={() => openTutor('Explícamelo desde cero')}>🧒 Explícamelo desde cero</button>
        <button className="btn" type="button" onClick={() => openTutor('Quiero entenderlo técnicamente')}>🔬 Quiero entenderlo técnicamente</button>
      </div>
      <div className="lesson-layout">
        <nav className="toc" aria-label="Pasos de la lección">
          {lesson.sections.map((s, i) => <a key={i} href={`#/leccion/${lesson.id}`} onClick={(e) => { e.preventDefault(); sectionRefs.current[i]?.scrollIntoView({ behavior: 'smooth' }); }} className={progress.sectionsSeen[`${lesson.id}:${i}`] ? 'seen' : ''}><span className="dot" />{SECTION_LABELS[s.kind]}</a>)}
        </nav>
        <div>
          {lesson.sections.map((s, i) => (
            <section key={i} className="section card" data-idx={i} ref={(el) => { sectionRefs.current[i] = el; }}>
              <div className="section-kind">{SECTION_LABELS[s.kind]}</div>
              <RichText text={s.body} />
              {s.widget && <Widget id={s.widget} />}
              {s.exercises?.map((e) => <ExerciseView key={e.id} exercise={e} onSolved={onSolved} />)}
            </section>
          ))}
          <div className="spread" style={{ marginTop: 20 }}>
            <a className="btn" href="#/ruta">← Mi ruta</a>
            {next && <a className="btn primary" href={`#/leccion/${next.id}`}>Siguiente: {next.title} →</a>}
          </div>
        </div>
      </div>
    </Layout>
  );
}

export function Reinforce({ skill }: { skill: string }) {
  const sk = SKILLS.find((s) => s.id === skill);
  const { progress } = useStore();
  const bank = useMemo(() => {
    const fromRem = REMEDIATION.filter((e) => e.skill === skill);
    const failed = [...new Set(progress.errors.filter((e) => e.skill === skill).map((e) => e.exerciseId))].map((id) => ALL_EXERCISES.get(id)?.exercise).filter(Boolean);
    return [...fromRem, ...failed.filter((e) => !fromRem.some((r) => r.id === e!.id))] as typeof fromRem;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [skill]);
  if (!sk) return <NotFound />;
  const st = progress.skills[skill];
  return (
    <Layout title={`Refuerzo: ${sk.name}`}>
      <h1>Refuerzo: {sk.name}</h1>
      <p className="lead">{needsReinforcement(st) ? 'Detecté varios errores recientes en este concepto. Antes de seguir con lo que depende de él, consolidemos la base con ejercicios más pequeños.' : 'Práctica adicional de este concepto.'}</p>
      <div className="card flat" style={{ marginBottom: 12 }}>
        <div className="small muted">Dominio actual: {Math.round((st?.mastery ?? 0) * 100)}% · Últimos intentos: {(st?.recent ?? []).map((r) => (r ? '✅' : '❌')).join(' ') || '—'}</div>
        <div className="small muted">Cuando aciertes varias veces seguidas, el bloqueo de las lecciones dependientes se levanta automáticamente.</div>
      </div>
      {bank.map((e) => <ExerciseView key={e.id} exercise={e} compact forceRetry />)}
      {!bank.length && <div className="notice">No hay ejercicios de refuerzo para este concepto todavía.</div>}
    </Layout>
  );
}

export function Review() {
  const { progress } = useStore();
  const [list] = useState(() => dueReviews(progress).slice(0, 12));
  return (
    <Layout title="Repaso espaciado">
      <h1>Repaso espaciado</h1>
      <p className="lead">Estos ejercicios ya los resolviste. Volver a ellos justo cuando empiezas a olvidarlos fija la memoria a largo plazo. Si aciertas, el próximo repaso se aleja; si fallas, vuelve pronto.</p>
      {list.length === 0 && <div className="notice ok">No tienes repasos pendientes hoy.</div>}
      {list.map((r) => { const ex = ALL_EXERCISES.get(r.exerciseId)?.exercise; return ex ? <ExerciseView key={ex.id} exercise={ex} forceRetry /> : null; })}
    </Layout>
  );
}

export function NotFound() {
  return <Layout title="No encontrado"><h1>Página no encontrada</h1><p><a href="#/" onClick={() => navigate('/')}>Volver al inicio</a></p></Layout>;
}
