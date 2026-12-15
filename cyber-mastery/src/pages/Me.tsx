import { useMemo, useRef, useState } from 'react';
import { useStore } from '../store';
import { Layout } from '../components/Layout';
import { RichText } from '../components/RichText';
import { normalizeAnswer } from '../components/ExerciseView';
import { TutorChat, useTutorHealth } from '../components/TutorPanel';
import { GLOSSARY, findTerm } from '../data/glossary';
import { SKILLS, PHASES, skillById } from '../data/curriculum';
import { LESSONS, ALL_EXERCISES } from '../data/lessons';
import { MISSIONS } from '../data/missions';
import { ACHIEVEMENTS } from '../data/achievements';
import { DIAGNOSTIC, NOSE_LABEL, PHASE_EXAMS } from '../data/assessments';
import { CTF } from '../data/ctf';
import { mastery, needsReinforcement, overallLevel, weekMinutes, updateSkill, MASTERY_UNLOCK, MASTERY_SOLID } from '../engine/adaptive';
import { exportProgress, importProgress } from '../engine/progress';
import { useRoute } from '../router';
import type { Exercise, McqExercise, TextExercise } from '../types';

// ---------------- Tutor ----------------
export function TutorPage() {
  const health = useTutorHealth();
  return (
    <Layout title="Profesor personal de IA" wide>
      <h1>Profesor personal de IA</h1>
      <div className="grid c2" style={{ marginBottom: 14 }}>
        <div className={`notice ${health?.ai ? 'ok' : 'warn'}`}>
          <strong>Tutor dinámico (IA): {health === null ? 'comprobando…' : health.ai ? `disponible (${health.model})` : 'no disponible'}</strong>
          <div className="small">{health?.ai ? 'Las respuestas marcadas «Tutor dinámico (IA)» las genera un modelo de Claude a través del servidor local de la academia. La clave de API vive solo en el servidor, nunca en el navegador.' : `Motivo: ${health?.reason ?? 'el servidor local no respondió'}. Para activarlo, sigue el README (variable ANTHROPIC_API_KEY en el servidor).`}</div>
        </div>
        <div className="notice">
          <strong>Explicaciones preprogramadas</strong>
          <div className="small">Siempre disponibles, sin internet. Responden con reglas fijas: pistas del ejercicio actual (sin dar la solución), explicación de tu último error, manual de comandos, glosario y prerrequisitos. Se marcan «Explicación preprogramada» para que nunca las confundas con la IA.</div>
        </div>
      </div>
      <div className="card"><TutorChat embedded /></div>
      <p className="small faint" style={{ marginTop: 8 }}>El tutor solo ve el contexto de la plataforma (lección, ejercicio, tu código y errores recientes). No accede a tu computador ni a otros sitios. Las respuestas de IA pueden contener errores: contrástalas con la lección y las referencias oficiales.</p>
    </Layout>
  );
}

// ---------------- Glosario ----------------
export function GlossaryPage() {
  const { query } = useRoute();
  const [q, setQ] = useState('');
  const sel = query.get('t');
  const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const list = GLOSSARY.filter((g) => !q || norm(`${g.term} ${g.aliases.join(' ')} ${g.simple}`).includes(norm(q))).sort((a, b) => a.term.localeCompare(b.term, 'es'));
  const current = sel ? findTerm(sel) ?? GLOSSARY.find((g) => g.id === sel) : null;
  return (
    <Layout title="Glosario interactivo" wide>
      <h1>Glosario interactivo</h1>
      <p className="lead">{GLOSSARY.length} términos, cada uno con definición simple y profesional, analogía, ejemplo, relación con seguridad y referencias oficiales cuando existen. En las lecciones, los términos subrayados abren su ficha.</p>
      <input type="search" placeholder="Buscar término…" value={q} onChange={(e) => setQ(e.target.value)} style={{ width: '100%', maxWidth: 420, marginBottom: 14 }} aria-label="Buscar en el glosario" />
      <div className="grid" style={{ gridTemplateColumns: 'minmax(180px, 260px) minmax(0, 1fr)' }}>
        <nav className="card flat" style={{ maxHeight: 600, overflow: 'auto', padding: 8 }}>
          {list.map((g) => <a key={g.id} href={`#/glosario?t=${g.id}`} className="nav" style={{ display: 'block', padding: '4px 8px', fontWeight: current?.id === g.id ? 700 : 400 }}>{g.term}</a>)}
          {!list.length && <div className="small faint">Sin resultados.</div>}
        </nav>
        <div>
          {current ? <TermCard id={current.id} /> : <div className="notice">Elige un término de la lista.</div>}
        </div>
      </div>
    </Layout>
  );
}

function TermCard({ id }: { id: string }) {
  const g = GLOSSARY.find((x) => x.id === id)!;
  return (
    <article className="card">
      <h2 style={{ marginTop: 0 }}>{g.term}</h2>
      {g.aliases.length > 0 && <div className="small faint">También: {g.aliases.join(', ')}</div>}
      <h3>Definición simple</h3><p>{g.simple}</p>
      <h3>Definición profesional</h3><p>{g.pro}</p>
      <h3>Analogía</h3><p>{g.analogy}</p>
      <h3>Ejemplo</h3><p className="mono small">{g.example}</p>
      {g.diagram && <><h3>Diagrama</h3><div className="console mono small">{g.diagram}</div></>}
      <h3>Relación con la ciberseguridad</h3><p>{g.security}</p>
      {g.related.length > 0 && <><h3>Términos relacionados</h3><div className="row">{g.related.map((r) => { const t = GLOSSARY.find((x) => x.id === r); return t ? <a key={r} className="chip" href={`#/glosario?t=${r}`}>{t.term}</a> : null; })}</div></>}
      {g.refs?.length ? <><h3>Referencias oficiales</h3><ul className="small">{g.refs.map((r) => <li key={r.url}><a href={r.url} target="_blank" rel="noopener noreferrer">{r.label}</a></li>)}</ul></> : <p className="small faint">Concepto general: sin referencia oficial específica.</p>}
    </article>
  );
}

// ---------------- Biblioteca ----------------
const LIBRARY: { area: string; items: { label: string; url: string; note: string }[] }[] = [
  { area: 'Linux y terminal', items: [
    { label: 'Manual de GNU Bash', url: 'https://www.gnu.org/software/bash/manual/', note: 'Referencia oficial de la shell Bash (inglés).' },
    { label: 'Manual de GNU Coreutils', url: 'https://www.gnu.org/software/coreutils/manual/', note: 'ls, cp, chmod, cat y demás utilidades básicas.' },
  ] },
  { area: 'Programación', items: [
    { label: 'Tutorial oficial de Python (español)', url: 'https://docs.python.org/es/3/tutorial/', note: 'Traducción oficial del tutorial de python.org.' },
    { label: 'Documentación de SQLite: lenguaje SQL', url: 'https://www.sqlite.org/lang.html', note: 'El motor de base de datos que usan los laboratorios.' },
    { label: 'MDN Web Docs (español)', url: 'https://developer.mozilla.org/es/', note: 'HTML, CSS, JavaScript y HTTP, mantenido por Mozilla.' },
  ] },
  { area: 'Redes', items: [
    { label: 'RFC 791 — Protocolo IP', url: 'https://www.rfc-editor.org/rfc/rfc791', note: 'Especificación original de IPv4.' },
    { label: 'RFC 1918 — Direcciones privadas', url: 'https://www.rfc-editor.org/rfc/rfc1918', note: '10/8, 172.16/12, 192.168/16.' },
    { label: 'RFC 5737 — Direcciones para documentación', url: 'https://www.rfc-editor.org/rfc/rfc5737', note: 'Por qué usamos 203.0.113.x y 198.51.100.x en los ejemplos.' },
    { label: 'IANA — Registro de puertos', url: 'https://www.iana.org/assignments/service-names-port-numbers/service-names-port-numbers.xhtml', note: 'Asignación oficial de puertos y servicios.' },
  ] },
  { area: 'Seguridad de aplicaciones', items: [
    { label: 'OWASP Top 10', url: 'https://owasp.org/Top10/', note: 'Los riesgos más críticos de aplicaciones web.' },
    { label: 'OWASP Cheat Sheet Series', url: 'https://cheatsheetseries.owasp.org/', note: 'Guías prácticas de defensa, por tema.' },
    { label: 'OWASP: prevención de inyección SQL', url: 'https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html', note: 'La base de la Misión 5.' },
    { label: 'CWE — Common Weakness Enumeration', url: 'https://cwe.mitre.org/', note: 'Catálogo de tipos de debilidades (p. ej., CWE-89).' },
    { label: 'CVE', url: 'https://www.cve.org/', note: 'Identificadores públicos de vulnerabilidades concretas.' },
  ] },
  { area: 'Defensa y respuesta', items: [
    { label: 'NIST Cybersecurity Framework', url: 'https://www.nist.gov/cyberframework', note: 'Marco de referencia para gestionar riesgo de ciberseguridad.' },
    { label: 'NIST SP 800-92 — Gestión de registros', url: 'https://csrc.nist.gov/pubs/sp/800/92/final', note: 'Guía sobre registros de seguridad.' },
    { label: 'MITRE ATT&CK', url: 'https://attack.mitre.org/', note: 'Base de conocimiento de tácticas y técnicas observadas en ataques reales.' },
  ] },
];

export function LibraryPage() {
  return (
    <Layout title="Biblioteca de conocimientos">
      <h1>Biblioteca de conocimientos</h1>
      <p className="lead">Fuentes primarias y oficiales, ordenadas por área. Cuando una lección afirma algo técnico, aquí está dónde comprobarlo. Muchas están en inglés: es el idioma de trabajo de la documentación técnica.</p>
      {LIBRARY.map((a) => (
        <section key={a.area} className="card" style={{ marginTop: 14 }}>
          <h2 style={{ marginTop: 0 }}>{a.area}</h2>
          <ul>{a.items.map((i) => <li key={i.url}><a href={i.url} target="_blank" rel="noopener noreferrer">{i.label}</a> — <span className="small muted">{i.note}</span></li>)}</ul>
        </section>
      ))}
      <h2>Lecciones de la academia</h2>
      <div className="row">{LESSONS.map((l) => <a key={l.id} className="chip" href={`#/leccion/${l.id}`}>{l.title}</a>)}</div>
    </Layout>
  );
}

// ---------------- Mis errores ----------------
export function ErrorsPage() {
  const { progress } = useStore();
  const bySkill = useMemo(() => {
    const m: Record<string, typeof progress.errors> = {};
    for (const e of progress.errors) (m[e.skill] ??= []).push(e);
    return Object.entries(m).sort((a, b) => b[1].length - a[1].length);
  }, [progress.errors]);
  return (
    <Layout title="Mis errores">
      <h1>Mis errores</h1>
      <p className="lead">Equivocarse es parte del método: cada error queda clasificado por el concepto que evalúa, con su diagnóstico. Así se ve qué concepto necesita refuerzo, en lugar de solo «cuántas malas» tuve.</p>
      {!bySkill.length && <div className="notice ok">Aún no hay errores registrados. Cuando falles un ejercicio, aparecerá aquí con su explicación.</div>}
      {bySkill.map(([skill, errs]) => {
        const sk = skillById(skill);
        const solvedLater = new Set(errs.filter((e) => progress.solved[e.exerciseId]).map((e) => e.exerciseId));
        return (
          <section key={skill} className="card" style={{ marginTop: 14 }}>
            <div className="spread">
              <h2 style={{ margin: 0 }}>{sk?.name ?? skill}</h2>
              <div className="row">{needsReinforcement(progress.skills[skill]) && <span className="tag warn">Necesita refuerzo</span>}<span className="tag">{errs.length} error(es)</span><a className="btn small" href={`#/refuerzo/${skill}`}>Practicar este concepto</a></div>
            </div>
            <div style={{ marginTop: 8 }}>
              {errs.slice(-8).reverse().map((e, i) => {
                const info = ALL_EXERCISES.get(e.exerciseId);
                return (
                  <div key={i} className="exercise" style={{ marginBottom: 8 }}>
                    <div className="small faint">{new Date(e.ts).toLocaleString('es')} {solvedLater.has(e.exerciseId) && <span className="tag ok">Luego lo resolviste</span>}</div>
                    <div className="small"><strong>Ejercicio:</strong> {info?.exercise.prompt.slice(0, 160) ?? e.exerciseId}</div>
                    {e.given && <div className="small mono">Tu respuesta: {e.given.slice(0, 200)}</div>}
                    <div className="small"><strong>Diagnóstico:</strong> {e.diagnosis}</div>
                    {info?.lessonId && <a className="small" href={`#/leccion/${info.lessonId}`}>Volver a la lección →</a>}
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </Layout>
  );
}

// ---------------- Evaluaciones ----------------
function examExercises(phase: string): (McqExercise | TextExercise)[] {
  const phases = phase === 'f4f5' ? ['f4', 'f5'] : [phase];
  return LESSONS.filter((l) => phases.includes(l.phase)).flatMap((l) => l.sections.flatMap((s) => s.exercises ?? [])).filter((e): e is McqExercise | TextExercise => e.type === 'mcq' || e.type === 'text');
}

function gradeOne(e: McqExercise | TextExercise, v: unknown): boolean {
  if (e.type === 'mcq') return v === e.answer;
  return e.accept.some((a) => normalizeAnswer(a) === normalizeAnswer(String(v ?? '')));
}

function Quiz({ id, title, items, diagnostic = false, onDone }: { id: string; title: string; items: (McqExercise | TextExercise)[]; diagnostic?: boolean; onDone: () => void }) {
  const { update, recordAttempt } = useStore();
  const [ans, setAns] = useState<Record<string, unknown>>({});
  const [graded, setGraded] = useState<{ score: number; total: number; per: Record<string, boolean> } | null>(null);
  const submit = () => {
    const per: Record<string, boolean> = {};
    let score = 0;
    for (const e of items) {
      const ok = gradeOne(e, ans[e.id]);
      per[e.id] = ok;
      if (ok) score++;
      const nose = e.type === 'mcq' && e.options[ans[e.id] as number] === NOSE_LABEL;
      if (diagnostic) {
        // El diagnóstico solo estima el punto de partida: un acierto sube el dominio; «No lo sé» o un error no penaliza.
        if (ok) update((p) => ({ ...p, skills: { ...p.skills, [e.skill]: updateSkill(p.skills[e.skill], true, 0) } }));
      } else if (!nose) {
        recordAttempt(e as Exercise, ok, String(e.type === 'mcq' ? e.options[ans[e.id] as number] ?? '' : ans[e.id] ?? ''), ok ? '' : `En la ${title} respondiste incorrectamente. Explicación: ${e.explanation}`, 0);
      }
    }
    setGraded({ score, total: items.length, per });
    update((p) => ({ ...p, diagnosticDone: p.diagnosticDone || diagnostic, assessments: [...p.assessments, { id, title, ts: Date.now(), score, total: items.length }].slice(-100) }));
  };
  return (
    <div>
      {items.map((e, i) => (
        <div key={e.id} className="exercise" style={{ marginBottom: 10 }}>
          <div style={{ fontWeight: 600, marginBottom: 6 }}>{i + 1}. <RichText text={e.prompt} /></div>
          {e.type === 'mcq' ? e.options.map((o, j) => (
            <label key={j} className="opt"><input type="radio" name={`${id}-${e.id}`} disabled={!!graded} checked={ans[e.id] === j} onChange={() => setAns({ ...ans, [e.id]: j })} /> {o}</label>
          )) : <input type="text" className="mono" disabled={!!graded} value={String(ans[e.id] ?? '')} onChange={(ev) => setAns({ ...ans, [e.id]: ev.target.value })} style={{ width: '100%' }} />}
          {graded && <div className={`feedback ${graded.per[e.id] ? 'ok' : 'bad'}`}>{graded.per[e.id] ? 'Correcto. ' : 'Incorrecto. '}<RichText text={e.explanation} /></div>}
        </div>
      ))}
      {!graded ? <button type="button" className="btn primary" onClick={submit} disabled={Object.keys(ans).length < items.length}>Entregar ({Object.keys(ans).length}/{items.length} respondidas)</button> : (
        <div className="notice ok"><strong>Resultado: {graded.score}/{graded.total}</strong> ({Math.round((graded.score / graded.total) * 100)} %). {diagnostic ? 'Ajusté tu punto de partida y tus recomendaciones en Inicio.' : 'Los errores quedaron registrados por concepto en «Mis errores».'} <button type="button" className="btn small" onClick={onDone}>Volver</button></div>
      )}
    </div>
  );
}

export function AssessmentsPage() {
  const { progress } = useStore();
  const [active, setActive] = useState<string | null>(null);
  const exams = PHASE_EXAMS.map((x) => ({ ...x, items: examExercises(x.phase) }));
  if (active) {
    const isDiag = active === 'diagnostico';
    const ex = exams.find((x) => x.id === active);
    return (
      <Layout title="Evaluación">
        <button type="button" className="btn small ghost" onClick={() => setActive(null)}>← Evaluaciones</button>
        <h1>{isDiag ? 'Evaluación diagnóstica' : ex!.title}</h1>
        {isDiag && <p className="lead">Sin nota ni penalización. Si no sabes, elige «{NOSE_LABEL}»: adivinar haría que el sistema te salte contenidos que necesitas.</p>}
        <Quiz id={active} title={isDiag ? 'evaluación diagnóstica' : ex!.title} items={isDiag ? DIAGNOSTIC : ex!.items} diagnostic={isDiag} onDone={() => setActive(null)} />
      </Layout>
    );
  }
  return (
    <Layout title="Evaluaciones">
      <h1>Evaluaciones</h1>
      <p className="lead">Además de estas pruebas de conceptos, la evaluación práctica ocurre en cada lección (ejercicios de terminal y de código validados automáticamente) y en las misiones de laboratorio.</p>
      <div className="grid c2" style={{ marginTop: 14 }}>
        <div className="card">
          <h3 style={{ marginTop: 0 }}>Evaluación diagnóstica {progress.diagnosticDone && <span className="tag ok">Realizada</span>}</h3>
          <p className="small muted">10 preguntas para saber desde dónde partir. Recomendado al empezar.</p>
          <button type="button" className="btn primary" onClick={() => setActive('diagnostico')}>{progress.diagnosticDone ? 'Repetir' : 'Comenzar'}</button>
        </div>
        {exams.map((x) => (
          <div key={x.id} className="card">
            <h3 style={{ marginTop: 0 }}>{x.title}</h3>
            <p className="small muted">{x.items.length} preguntas conceptuales de las lecciones de la fase.</p>
            <button type="button" className="btn" disabled={!x.items.length} onClick={() => setActive(x.id)}>Comenzar</button>
          </div>
        ))}
      </div>
      <h2>Historial</h2>
      {!progress.assessments.length ? <div className="small faint">Aún no hay evaluaciones registradas.</div> : (
        <table className="small" style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr><th style={{ textAlign: 'left' }}>Fecha</th><th style={{ textAlign: 'left' }}>Evaluación</th><th style={{ textAlign: 'left' }}>Resultado</th></tr></thead>
          <tbody>{[...progress.assessments].reverse().map((a, i) => <tr key={i}><td>{new Date(a.ts).toLocaleString('es')}</td><td>{a.title}</td><td>{a.score}/{a.total}</td></tr>)}</tbody>
        </table>
      )}
    </Layout>
  );
}

// ---------------- Mi progreso ----------------
function SkillTree() {
  const { progress } = useStore();
  const phases = [...new Set(SKILLS.map((s) => s.phase))];
  const pos: Record<string, { x: number; y: number }> = {};
  const colW = 150, rowH = 56;
  phases.forEach((ph, c) => SKILLS.filter((s) => s.phase === ph).forEach((s, r) => { pos[s.id] = { x: 20 + c * colW, y: 20 + r * rowH }; }));
  const h = Math.max(...Object.values(pos).map((p) => p.y)) + 60;
  const w = 20 + phases.length * colW;
  return (
    <svg className="tree-svg" viewBox={`0 0 ${w} ${h}`} role="img" aria-label="Árbol de habilidades">
      {SKILLS.flatMap((s) => s.prereqs.filter((p) => pos[p]).map((p) => <line key={`${p}-${s.id}`} x1={pos[p].x + 120} y1={pos[p].y + 20} x2={pos[s.id].x} y2={pos[s.id].y + 20} stroke="var(--border)" strokeWidth={1.5} />))}
      {SKILLS.map((s) => {
        const m = mastery(progress, s.id);
        const fill = m >= MASTERY_SOLID ? 'var(--accent)' : m >= MASTERY_UNLOCK ? 'color-mix(in srgb, var(--accent) 45%, var(--surface))' : m > 0 ? 'color-mix(in srgb, var(--warn) 30%, var(--surface))' : 'var(--surface-2)';
        return (
          <a key={s.id} href={`#/refuerzo/${s.id}`}>
            <g className="node" transform={`translate(${pos[s.id].x},${pos[s.id].y})`}>
              <rect width={120} height={40} rx={10} fill={fill} />
              <text x={60} y={18} textAnchor="middle" style={{ fontSize: 11 }}>{s.name.length > 18 ? s.name.slice(0, 17) + '…' : s.name}</text>
              <text x={60} y={32} textAnchor="middle" style={{ fontSize: 10 }}>{Math.round(m * 100)}%</text>
              <title>{s.name}: {Math.round(m * 100)}% — {s.description}</title>
            </g>
          </a>
        );
      })}
    </svg>
  );
}

export function ProgressPage() {
  const { progress, update, reset, replace, toast } = useStore();
  const fileRef = useRef<HTMLInputElement>(null);
  const lvl = overallLevel(progress);
  const week = weekMinutes(progress);
  const totalMin = Math.round(Object.values(progress.studySeconds).reduce((a, b) => a + b, 0) / 60);
  const attempts = Object.values(progress.skills).reduce((a, s) => a + s.attempts, 0);
  const correct = Object.values(progress.skills).reduce((a, s) => a + s.correct, 0);
  const days = [...Array(14)].map((_, i) => { const d = new Date(Date.now() - (13 - i) * 86400000); const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; return { k, label: d.getDate(), min: Math.round((progress.studySeconds[k] ?? 0) / 60) }; });
  const maxMin = Math.max(30, ...days.map((d) => d.min));

  const doExport = () => {
    const url = URL.createObjectURL(new Blob([exportProgress(progress)], { type: 'application/json' }));
    const a = document.createElement('a'); a.href = url; a.download = 'cyber-mastery-progreso.json'; a.click(); URL.revokeObjectURL(url);
  };
  const doImport = async (f: File) => {
    const r = importProgress(await f.text());
    if (r.ok) { replace(r.progress); toast('Progreso importado'); } else toast(`No se pudo importar: ${r.error}`);
  };

  return (
    <Layout title="Mi progreso" wide>
      <h1>Mi progreso</h1>
      <div className="grid c4">
        <div className="card"><div className="stat-label">Nivel</div><div className="stat" style={{ fontSize: 22 }}>{lvl.label}</div><div className="small muted">Dominio promedio {Math.round(lvl.avg * 100)} %</div></div>
        <div className="card"><div className="stat-label">Horas de estudio activo</div><div className="stat">{(totalMin / 60).toFixed(1)} h</div><div className="small muted">Solo cuenta con la pestaña visible y actividad reciente</div></div>
        <div className="card"><div className="stat-label">Precisión</div><div className="stat">{attempts ? Math.round((correct / attempts) * 100) : 0} %</div><div className="small muted">{correct}/{attempts} intentos correctos</div></div>
        <div className="card"><div className="stat-label">Logros</div><div className="stat">{Object.keys(progress.achievements).length}/{ACHIEVEMENTS.length}</div></div>
      </div>

      <section className="card" style={{ marginTop: 16 }}>
        <div className="spread"><h2 style={{ margin: 0 }}>Meta semanal</h2>
          <label className="row small">Minutos por semana <input type="number" min={30} max={2000} step={10} value={progress.weeklyGoalMinutes} onChange={(e) => update((p) => ({ ...p, weeklyGoalMinutes: Math.min(2000, Math.max(30, Number(e.target.value) || 30)) }))} style={{ width: 90 }} /></label>
        </div>
        <div className="progress-bar" style={{ margin: '10px 0' }}><div style={{ width: `${Math.min(100, (week / progress.weeklyGoalMinutes) * 100)}%` }} /></div>
        <div className="small muted">{week} de {progress.weeklyGoalMinutes} minutos en los últimos 7 días.</div>
        <svg viewBox="0 0 420 110" style={{ width: '100%', maxWidth: 560, marginTop: 10 }} role="img" aria-label="Minutos de estudio de los últimos 14 días">
          {days.map((d, i) => { const hh = (d.min / maxMin) * 80; return <g key={d.k}><rect x={i * 30 + 4} y={90 - hh} width={22} height={hh} rx={4} fill="var(--accent)"><title>{d.k}: {d.min} min</title></rect><text x={i * 30 + 15} y={104} textAnchor="middle" style={{ fontSize: 9, fill: 'var(--muted)' }}>{d.label}</text></g>; })}
        </svg>
      </section>

      <section className="card" style={{ marginTop: 16 }}>
        <h2 style={{ marginTop: 0 }}>Árbol de habilidades</h2>
        <p className="small muted">Columnas por fase; las líneas muestran prerrequisitos. Verde intenso: dominio sólido (≥ {Math.round(MASTERY_SOLID * 100)} %). Verde claro: desbloquea lo siguiente (≥ {Math.round(MASTERY_UNLOCK * 100)} %). Ámbar: en progreso. Clic para practicar.</p>
        <div style={{ overflowX: 'auto' }}><SkillTree /></div>
      </section>

      <div className="grid c2" style={{ marginTop: 16 }}>
        <section className="card">
          <h2 style={{ marginTop: 0 }}>Avance por fase</h2>
          {PHASES.map((ph) => { const ls = LESSONS.filter((l) => l.phase === ph.id); const d = ls.filter((l) => progress.lessonsDone[l.id]).length; return (
            <div key={ph.id} style={{ marginBottom: 8 }}><div className="spread small"><span>Fase {ph.number}: {ph.short}</span><span>{ls.length ? `${d}/${ls.length} lecciones` : 'planificada'}</span></div><div className="progress-bar"><div style={{ width: `${ls.length ? (d / ls.length) * 100 : 0}%` }} /></div></div>
          ); })}
          <h3>Misiones</h3>
          {MISSIONS.map((m) => <div key={m.id} className="small">{progress.missionsDone[m.id] ? '✅' : '⬜'} Misión {m.number}: {m.title}</div>)}
          <h3>CTF</h3>
          <div className="small">{Object.keys(progress.ctfSolved).length}/{CTF.length} desafíos resueltos</div>
        </section>
        <section className="card">
          <h2 style={{ marginTop: 0 }}>Logros</h2>
          {ACHIEVEMENTS.map((a) => <div key={a.id} className="small" style={{ opacity: progress.achievements[a.id] ? 1 : 0.5, marginBottom: 4 }}>{progress.achievements[a.id] ? '🏅' : '🔒'} <strong>{a.title}</strong> — {a.description}</div>)}
          <div className="notice small" style={{ marginTop: 10 }}>Los logros y constancias de esta plataforma son <strong>internos</strong> y sirven para medir tu avance personal. No son certificaciones ni acreditaciones profesionales reconocidas.</div>
        </section>
      </div>

      <section className="card" style={{ marginTop: 16 }}>
        <h2 style={{ marginTop: 0 }}>Mis datos</h2>
        <p className="small muted">Tu progreso se guarda solo en este navegador (localStorage). Exporta un respaldo para no perderlo o para pasarlo a otro equipo.</p>
        <label className="field" style={{ maxWidth: 320 }}>Tu nombre (opcional)<input type="text" value={progress.name} maxLength={60} onChange={(e) => update((p) => ({ ...p, name: e.target.value.slice(0, 60) }))} /></label>
        <div className="row" style={{ marginTop: 10 }}>
          <button type="button" className="btn" onClick={doExport}>Exportar respaldo (.json)</button>
          <button type="button" className="btn" onClick={() => fileRef.current?.click()}>Importar respaldo</button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) doImport(f); e.target.value = ''; }} />
          <button type="button" className="btn ghost" onClick={() => { if (confirm('¿Borrar TODO tu progreso en este navegador? No se puede deshacer (salvo que tengas un respaldo).')) { reset(); toast('Progreso reiniciado'); } }}>Reiniciar progreso</button>
        </div>
      </section>
    </Layout>
  );
}

