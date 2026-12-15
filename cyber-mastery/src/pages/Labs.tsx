import { useMemo, useState } from 'react';
import { useStore } from '../store';
import { Layout } from '../components/Layout';
import { TerminalView } from '../components/TerminalView';
import { CodeRunner } from '../components/CodeRunner';
import { NetworkSim } from '../components/NetworkSim';
import { Widget } from '../components/Widgets';
import { MISSIONS, missionById, MISSION2_TESTS, type Mission } from '../data/missions';
import { INCIDENT_LOGS, INCIDENT_QUESTIONS, type IncidentQuestion } from '../data/incident';
import { SQLI_VULNERABLE, SQLI_SOLUTION, SQLI_TESTS } from '../data/lessons/f5';
import { M6_SCOPE, M6_OBSERVATIONS, M6_CLASS_LABEL, SEVERITIES, type M6Class, type Severity } from '../data/assessment-m6';
import { skillById } from '../data/curriculum';
import { mastery, MASTERY_UNLOCK, updateSkill } from '../engine/adaptive';
import { normalizeAnswer } from '../components/ExerciseView';

const MISSION2_STARTER = `# Misión 2: línea de inventario
# 1) Pide el nombre del servidor con input()
# 2) Pide la cantidad de núcleos y conviértela a entero con int()
# 3) Muestra: INVENTARIO: <nombre> tiene <n> núcleos (<n*2> hilos)

nombre = input("Nombre del servidor: ")
`;
const MISSION2_SOLUTION = `nombre = input("Nombre del servidor: ")   # texto tal cual
nucleos = int(input("Núcleos: "))          # int() convierte "4" (texto) en 4 (número)
hilos = nucleos * 2                         # cada núcleo ejecuta 2 hilos en este ejemplo
print(f"INVENTARIO: {nombre} tiene {nucleos} núcleos ({hilos} hilos)")`;

function useMissionComplete() {
  const { update, toast } = useStore();
  return (m: Mission) => update((p) => {
    if (p.missionsDone[m.id]) return p;
    setTimeout(() => toast(`✅ Misión ${m.number} completada: ${m.title}`), 0);
    return { ...p, missionsDone: { ...p.missionsDone, [m.id]: Date.now() }, skills: { ...p.skills, [m.skill]: updateSkill(p.skills[m.skill], true, 0) } };
  });
}

function useMissionState<T extends Record<string, unknown>>(id: string, initial: T): [T, (patch: Partial<T>) => void] {
  const { progress, update } = useStore();
  const state = { ...initial, ...(progress.missionState[id] as Partial<T> | undefined) } as T;
  const set = (patch: Partial<T>) => update((p) => ({ ...p, missionState: { ...p.missionState, [id]: { ...(p.missionState[id] ?? {}), ...patch } } }));
  return [state, set];
}

export function Labs() {
  const { progress } = useStore();
  return (
    <Layout title="Laboratorios virtuales">
      <h1>Laboratorios virtuales</h1>
      <p className="lead">Misiones prácticas con objetivos, material de estudio, pistas progresivas y validación automática. Todo ocurre dentro de la plataforma: terminal simulada, Python aislado, red simulada y aplicaciones de laboratorio con datos ficticios.</p>
      <div className="grid c2" style={{ marginTop: 16 }}>
        {MISSIONS.map((m) => {
          const ready = m.requires.every((r) => mastery(progress, r) >= MASTERY_UNLOCK);
          const done = !!progress.missionsDone[m.id];
          return (
            <a key={m.id} href={`#/laboratorios/${m.id}`} className="card" style={{ color: 'inherit', textDecoration: 'none' }}>
              <div className="row" style={{ marginBottom: 6 }}>
                <span className="tag">Misión {m.number}</span>
                <span className="tag info">{m.difficulty}</span>
                {done ? <span className="tag ok">Completada</span> : ready ? <span className="tag ok">Lista para empezar</span> : <span className="tag warn">Prerrequisitos pendientes</span>}
              </div>
              <h3 style={{ margin: '0 0 4px' }}>{m.title}</h3>
              <div className="muted small">{m.story}</div>
            </a>
          );
        })}
      </div>
    </Layout>
  );
}

export function MissionPage({ id }: { id: string }) {
  const { progress } = useStore();
  const m = missionById(id);
  const [hints, setHints] = useState(0);
  if (!m) return <Layout title="Misión no encontrada"><h1>Misión no encontrada</h1><a href="#/laboratorios">Volver a laboratorios</a></Layout>;
  const missing = m.requires.filter((r) => mastery(progress, r) < MASTERY_UNLOCK);
  const done = !!progress.missionsDone[m.id];
  return (
    <Layout title={`Misión ${m.number}: ${m.title}`} wide>
      <a href="#/laboratorios" className="small">← Laboratorios</a>
      <div className="row" style={{ marginTop: 8 }}><span className="tag">Misión {m.number}</span><span className="tag info">{m.difficulty}</span>{done && <span className="tag ok">Completada</span>}</div>
      <h1>{m.title}</h1>
      <p className="lead">{m.story}</p>
      {missing.length > 0 && (
        <div className="notice warn">Te recomiendo dominar primero: {missing.map((r) => <a key={r} href={`#/refuerzo/${r}`} style={{ marginRight: 8 }}>{skillById(r)?.name ?? r} ({Math.round(mastery(progress, r) * 100)} %)</a>)}. Puedes intentarlo igual, pero te costará más.</div>
      )}
      <div className="grid c3" style={{ marginTop: 14 }}>
        <div className="card flat"><strong>Objetivos</strong><ol className="small" style={{ paddingLeft: 18, margin: '6px 0 0' }}>{m.objectives.map((o) => <li key={o}>{o}</li>)}</ol></div>
        <div className="card flat"><strong>Material de estudio</strong><ul className="small" style={{ paddingLeft: 18, margin: '6px 0 0' }}>{m.material.map((x) => <li key={x.route}><a href={`#${x.route}`}>{x.label}</a></li>)}</ul></div>
        <div className="card flat"><strong>Pistas</strong>
          {m.hints.slice(0, hints).map((h, i) => <div key={i} className="hint small">Pista {i + 1}: {h}</div>)}
          {hints < m.hints.length ? <button type="button" className="btn small ghost" style={{ marginTop: 6 }} onClick={() => setHints(hints + 1)}>Mostrar pista {hints + 1} de {m.hints.length}</button> : <div className="small faint" style={{ marginTop: 6 }}>No hay más pistas. Pregunta al tutor si sigues con dudas.</div>}
        </div>
      </div>
      <div style={{ marginTop: 18 }}>
        {m.id === 'm1' && <TerminalMission m={m} check="mision1-completa" />}
        {m.id === 'm7' && <TerminalMission m={m} check="grep-fallidos" />}
        {m.id === 'm2' && <Mission2 m={m} />}
        {m.id === 'm3' && <Mission3 m={m} />}
        {m.id === 'm4' && <Mission4 m={m} />}
        {m.id === 'm5' && <Mission5 m={m} />}
        {m.id === 'm6' && <Mission6 m={m} />}
      </div>
    </Layout>
  );
}

function TerminalMission({ m, check }: { m: Mission; check: string }) {
  const complete = useMissionComplete();
  return (
    <div className="card">
      <h2 style={{ marginTop: 0 }}>Laboratorio</h2>
      <p className="small muted">Cada objetivo se valida revisando el estado real del sistema de archivos simulado, no solo el texto que escribes.</p>
      <TerminalView check={check} height={380} onCheck={(r) => { if (r.ok) complete(m); }} />
    </div>
  );
}

function Mission2({ m }: { m: Mission }) {
  const complete = useMissionComplete();
  return (
    <div className="card">
      <h2 style={{ marginTop: 0 }}>Editor</h2>
      <p className="small muted">«Ejecutar» usa las entradas que escribas abajo. «Comprobar con pruebas» ejecuta tu programa con otros valores para verificar que funciona en general, no solo con un ejemplo.</p>
      <CodeRunner storageKey="mission-m2" starter={MISSION2_STARTER} tests={MISSION2_TESTS} stdin={['web01', '4']} showStdinEditor solution={MISSION2_SOLUTION} onResult={(o) => { if (o.allPassed) complete(m); }} />
    </div>
  );
}

function Mission3({ m }: { m: Mission }) {
  const complete = useMissionComplete();
  const [st, set] = useMissionState('m3', { ping: false, web: false });
  return (
    <div className="card">
      <h2 style={{ marginTop: 0 }}>Red del laboratorio</h2>
      <p className="small muted">Haz clic en un equipo para ver y editar su configuración. Ejecuta las pruebas y sigue el recorrido de cada paquete para encontrar dónde se detiene.</p>
      <div className="row" style={{ marginBottom: 10 }}>
        <span className={`tag ${st.ping ? 'ok' : ''}`}>{st.ping ? '✅' : '⬜'} PC-Ana hace ping a 10.10.0.80</span>
        <span className={`tag ${st.web ? 'ok' : ''}`}>{st.web ? '✅' : '⬜'} PC-Beto carga http://intranet.lab</span>
      </div>
      <NetworkSim onResults={(_t, kind, from, target, r) => {
        if (!r.ok) return;
        const patch: Partial<typeof st> = {};
        if (kind === 'ping' && from === 'pc1' && target === '10.10.0.80') patch.ping = true;
        if (kind === 'web' && from === 'pc2' && target === 'intranet.lab') patch.web = true;
        if (Object.keys(patch).length) {
          set(patch);
          if ({ ...st, ...patch }.ping && { ...st, ...patch }.web) complete(m);
        }
      }} />
      {st.ping && st.web && <div className="feedback ok">Diagnóstico completo. Fallaban dos cosas distintas: (1) faltaba el enlace físico entre el router y el servidor web — capa 1, ningún paquete puede cruzar un cable que no existe; (2) PC-Beto estaba en otra red (192.168.2.x) y sin puerta de enlace — capa 3, no podía hablar ni con el DNS ni con el router. Diagnosticar por capas, de abajo hacia arriba, es el método profesional.</div>}
    </div>
  );
}

function checkIncident(q: IncidentQuestion, v: unknown): boolean {
  if (q.type === 'text') return (q.accept ?? []).some((a) => normalizeAnswer(a) === normalizeAnswer(String(v ?? '')));
  if (q.type === 'mcq') return v === q.answer;
  const sel = [...((v as number[]) ?? [])].sort().join(',');
  return sel === [...(q.answer as number[])].sort().join(',');
}

function Mission4({ m }: { m: Mission }) {
  const complete = useMissionComplete();
  const [filter, setFilter] = useState('');
  const [source, setSource] = useState<'todas' | 'auth' | 'web' | 'sistema'>('todas');
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const logs = useMemo(() => INCIDENT_LOGS.filter((l) => (source === 'todas' || l.source === source) && (!filter || `${l.ts} ${l.text}`.toLowerCase().includes(filter.toLowerCase()))), [filter, source]);
  const mark = (t: string) => {
    if (!filter) return t;
    const i = t.toLowerCase().indexOf(filter.toLowerCase());
    if (i < 0) return t;
    return <>{t.slice(0, i)}<mark>{t.slice(i, i + filter.length)}</mark>{t.slice(i + filter.length)}</>;
  };
  const verify = (q: IncidentQuestion) => {
    const ok = checkIncident(q, answers[q.id]);
    const next = { ...checked, [q.id]: ok };
    setChecked(next);
    if (INCIDENT_QUESTIONS.every((x) => next[x.id])) complete(m);
  };
  return (
    <div className="grid" style={{ gridTemplateColumns: 'minmax(0, 1.3fr) minmax(0, 1fr)' }}>
      <div className="card">
        <h2 style={{ marginTop: 0 }}>Registros (sintéticos)</h2>
        <p className="small muted">Datos inventados para el laboratorio. Las IP 203.0.113.x y 198.51.100.x están reservadas para documentación (RFC 5737) y no pertenecen a nadie.</p>
        <div className="row" style={{ marginBottom: 8 }}>
          <input type="search" placeholder="Filtrar texto (ej.: Failed, 203.0.113.45, sudo)" value={filter} onChange={(e) => setFilter(e.target.value)} style={{ flex: 1, minWidth: 180 }} aria-label="Filtrar registros" />
          <select value={source} onChange={(e) => setSource(e.target.value as typeof source)} aria-label="Fuente">
            <option value="todas">Todas las fuentes</option><option value="auth">Autenticación</option><option value="web">Web/red</option><option value="sistema">Sistema</option>
          </select>
        </div>
        <div className="small faint" style={{ marginBottom: 4 }}>{logs.length} de {INCIDENT_LOGS.length} líneas</div>
        <div style={{ maxHeight: 520, overflow: 'auto' }}>
          {logs.map((l, i) => <div key={i} className="logline"><span className="faint">{l.ts} [{l.source}]</span> {mark(l.text)}</div>)}
        </div>
      </div>
      <div className="card">
        <h2 style={{ marginTop: 0 }}>Preguntas de la investigación</h2>
        {INCIDENT_QUESTIONS.map((q) => (
          <div key={q.id} className="exercise" style={{ marginBottom: 12 }}>
            <div style={{ fontWeight: 600, marginBottom: 6 }}>{q.prompt}</div>
            {q.type === 'text' && <input type="text" className="mono" value={String(answers[q.id] ?? '')} onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })} style={{ width: '100%' }} />}
            {q.type === 'mcq' && q.options!.map((o, i) => (
              <label key={i} className="opt"><input type="radio" name={q.id} checked={answers[q.id] === i} onChange={() => setAnswers({ ...answers, [q.id]: i })} /> {o}</label>
            ))}
            {q.type === 'multi' && q.options!.map((o, i) => {
              const sel = (answers[q.id] as number[]) ?? [];
              return <label key={i} className="opt"><input type="checkbox" checked={sel.includes(i)} onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.checked ? [...sel, i] : sel.filter((x) => x !== i) })} /> {o}</label>;
            })}
            <button type="button" className="btn small" style={{ marginTop: 6 }} onClick={() => verify(q)}>Verificar</button>
            {q.id in checked && <div className={`feedback ${checked[q.id] ? 'ok' : 'bad'}`}>{checked[q.id] ? q.feedbackOk : q.feedbackBad}</div>}
          </div>
        ))}
      </div>
    </div>
  );
}

function Mission5({ m }: { m: Mission }) {
  const complete = useMissionComplete();
  const [risk, setRisk] = useState('');
  const [riskOk, setRiskOk] = useState<boolean | null>(null);
  const [testsOk, setTestsOk] = useState(false);
  const [st, set] = useMissionState('m5', { risk: false, tests: false });
  const finish = (r: boolean, t: boolean) => { if (r && t) complete(m); };
  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div className="card">
        <h2 style={{ marginTop: 0 }}>Paso 1 — Observa y verifica (aplicación de laboratorio)</h2>
        <p className="small muted">Prueba primero un inicio de sesión normal. Después escribe una sola comilla <code>'</code> en el usuario y observa la consulta. Una prueba mínima basta para confirmar el hallazgo: no hace falta extraer datos.</p>
        <Widget id="sqli-demo" />
      </div>
      <div className="card">
        <h2 style={{ marginTop: 0 }}>Paso 2 — Explica el riesgo</h2>
        <p className="small muted">Con tus palabras: ¿qué permite este fallo y qué propiedad de la tríada CIA afecta? (mínimo 2 frases)</p>
        <textarea rows={3} style={{ width: '100%' }} value={risk} onChange={(e) => setRisk(e.target.value)} />
        <button type="button" className="btn small" style={{ marginTop: 6 }} onClick={() => {
          const t = normalizeAnswer(risk);
          const ok = t.length > 60 && /(confidencial|integridad|disponib)/.test(t) && /(sin clave|sin contrase|administrador|admin|otro usuario|datos|consulta)/.test(t);
          setRiskOk(ok); if (ok) { set({ risk: true }); finish(true, st.tests || testsOk); }
        }}>Revisar explicación</button>
        {riskOk !== null && <div className={`feedback ${riskOk ? 'ok' : 'bad'}`}>{riskOk ? 'Bien explicado. El atacante modifica la consulta y puede entrar como otro usuario (incluso administrador) sin clave: afecta la confidencialidad (ve datos ajenos) y la integridad (podría modificarlos).' : 'Te falta precisar QUÉ permite (por ejemplo, entrar como administrador sin clave o leer datos ajenos) y QUÉ propiedad de la tríada CIA se ve afectada (confidencialidad, integridad o disponibilidad). Esta revisión es automática por palabras clave: si crees que tu respuesta es correcta, muéstrasela al tutor.'}</div>}
      </div>
      <div className="card">
        <h2 style={{ marginTop: 0 }}>Paso 3 — Corrige el código y verifícalo</h2>
        <p className="small muted">El código se ejecuta en Python aislado contra una base SQLite de laboratorio con datos ficticios. Las pruebas comprueban que la corrección bloquea las cargas de prueba Y que los usuarios legítimos (incluido uno con apóstrofo en el nombre) siguen entrando.</p>
        <CodeRunner storageKey="mission-m5" starter={SQLI_VULNERABLE} tests={SQLI_TESTS} useDb solution={SQLI_SOLUTION} onResult={(o) => { if (o.allPassed) { setTestsOk(true); set({ tests: true }); finish(st.risk || !!riskOk, true); } }} />
      </div>
      <div className="row"><span className={`tag ${st.risk ? 'ok' : ''}`}>{st.risk ? '✅' : '⬜'} Riesgo explicado</span><span className={`tag ${st.tests ? 'ok' : ''}`}>{st.tests ? '✅' : '⬜'} Corrección verificada con pruebas</span></div>
    </div>
  );
}

type M6Answer = { cls?: M6Class; sev?: Severity; fix?: string };

function Mission6({ m }: { m: Mission }) {
  const complete = useMissionComplete();
  const [ack, setAck] = useState(false);
  const [ans, setAns] = useState<Record<string, M6Answer>>({});
  const [review, setReview] = useState<Record<string, { ok: boolean; msg: string }> | null>(null);
  const [report, setReport] = useState('');

  const evaluate = () => {
    const r: Record<string, { ok: boolean; msg: string }> = {};
    for (const o of M6_OBSERVATIONS) {
      const a = ans[o.id] ?? {};
      if (a.cls !== o.expected) { r[o.id] = { ok: false, msg: `Clasificación incorrecta. ${o.expected === 'fuera-alcance' ? 'Revisa el documento de alcance.' : o.expected === 'falso-positivo' ? 'Lee la evidencia completa: ¿se verificó realmente?' : 'La evidencia muestra un problema real y verificado.'}` }; continue; }
      if (o.expected === 'hallazgo') {
        if (!a.sev || !o.severities!.includes(a.sev)) { r[o.id] = { ok: false, msg: `La clasificación es correcta, pero la severidad no se justifica con la evidencia. Piensa en el impacto y en lo fácil que es explotarlo.` }; continue; }
        const fix = normalizeAnswer(a.fix ?? '');
        if (fix.length < 15 || !o.remediationKeywords!.some((k) => fix.includes(normalizeAnswer(k)))) { r[o.id] = { ok: false, msg: 'Falta una recomendación concreta que ataque la causa (no solo el síntoma).' }; continue; }
      }
      r[o.id] = { ok: true, msg: o.why };
    }
    setReview(r);
    if (Object.values(r).every((x) => x.ok)) {
      const findings = M6_OBSERVATIONS.filter((o) => o.expected === 'hallazgo');
      const order = (s?: Severity) => SEVERITIES.indexOf(s ?? 'Informativa');
      findings.sort((a, b) => order(ans[a.id].sev) - order(ans[b.id].sev));
      const txt = [
        `INFORME DE EVALUACIÓN DE SEGURIDAD — EJERCICIO DE LABORATORIO`,
        `Cliente: ${M6_SCOPE.client}`,
        `Documento generado en Cyber Mastery AI con datos ficticios. No corresponde a ningún sistema real.`,
        ``,
        `1. ALCANCE`,
        ...M6_SCOPE.inScope.map((s) => `   - Dentro: ${s}`),
        ...M6_SCOPE.outOfScope.map((s) => `   - Fuera: ${s}`),
        ``,
        `2. RESUMEN EJECUTIVO`,
        `   Se verificaron ${findings.length} hallazgos. Prioridad inmediata: ${findings.filter((f) => ['Crítica', 'Alta'].includes(ans[f.id].sev!)).map((f) => f.title).join('; ')}.`,
        ``,
        `3. HALLAZGOS (ordenados por severidad)`,
        ...findings.flatMap((f, i) => [`   3.${i + 1} [${ans[f.id].sev}] ${f.title}`, `        Evidencia: ${f.evidence}`, `        Análisis: ${f.why}`, `        Recomendación: ${ans[f.id].fix}`, '']),
        `4. OBSERVACIONES DESCARTADAS`,
        ...M6_OBSERVATIONS.filter((o) => o.expected !== 'hallazgo').map((o) => `   - ${o.title}: ${M6_CLASS_LABEL[o.expected]}. ${o.why}`),
      ].join('\n');
      setReport(txt);
      complete(m);
    }
  };

  const download = () => {
    const url = URL.createObjectURL(new Blob([report], { type: 'text/plain;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = 'informe-tiendalab-laboratorio.txt'; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div className="card">
        <h2 style={{ marginTop: 0 }}>1. Alcance y reglas de participación (ficticio)</h2>
        <div className="grid c3">
          <div><strong className="small">Dentro del alcance</strong><ul className="small">{M6_SCOPE.inScope.map((s) => <li key={s}>{s}</li>)}</ul></div>
          <div><strong className="small">Fuera del alcance</strong><ul className="small">{M6_SCOPE.outOfScope.map((s) => <li key={s}>{s}</li>)}</ul></div>
          <div><strong className="small">Reglas</strong><ul className="small">{M6_SCOPE.rules.map((s) => <li key={s}>{s}</li>)}</ul></div>
        </div>
        <label className="row small"><input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} /> Leí el alcance. Entiendo que evaluar algo fuera de él, aunque sea técnicamente posible, no está autorizado.</label>
      </div>
      {ack && (
        <div className="card">
          <h2 style={{ marginTop: 0 }}>2. Clasifica la evidencia recopilada</h2>
          {M6_OBSERVATIONS.map((o) => {
            const a = ans[o.id] ?? {};
            const setA = (patch: M6Answer) => setAns({ ...ans, [o.id]: { ...a, ...patch } });
            return (
              <div key={o.id} className="exercise" style={{ marginBottom: 12 }}>
                <strong>{o.title}</strong>
                <div className="mono small muted" style={{ margin: '4px 0 8px' }}>{o.evidence}</div>
                <div className="row">
                  <select value={a.cls ?? ''} onChange={(e) => setA({ cls: e.target.value as M6Class })} aria-label="Clasificación">
                    <option value="">Clasificación…</option>
                    {(Object.keys(M6_CLASS_LABEL) as M6Class[]).map((k) => <option key={k} value={k}>{M6_CLASS_LABEL[k]}</option>)}
                  </select>
                  {a.cls === 'hallazgo' && (
                    <select value={a.sev ?? ''} onChange={(e) => setA({ sev: e.target.value as Severity })} aria-label="Severidad">
                      <option value="">Severidad…</option>
                      {SEVERITIES.map((s) => <option key={s}>{s}</option>)}
                    </select>
                  )}
                </div>
                {a.cls === 'hallazgo' && <textarea rows={2} placeholder="Recomendación de remediación (qué cambiar y por qué)" style={{ width: '100%', marginTop: 8 }} value={a.fix ?? ''} onChange={(e) => setA({ fix: e.target.value })} />}
                {review?.[o.id] && <div className={`feedback ${review[o.id].ok ? 'ok' : 'bad'}`}>{review[o.id].msg}</div>}
              </div>
            );
          })}
          <button type="button" className="btn primary" onClick={evaluate}>Revisar clasificación y generar informe</button>
        </div>
      )}
      {report && (
        <div className="card">
          <h2 style={{ marginTop: 0 }}>3. Informe final</h2>
          <div className="console" style={{ maxHeight: 420, overflow: 'auto' }}>{report}</div>
          <button type="button" className="btn" style={{ marginTop: 8 }} onClick={download}>Descargar informe (.txt)</button>
        </div>
      )}
    </div>
  );
}
