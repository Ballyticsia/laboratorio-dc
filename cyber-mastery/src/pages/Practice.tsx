import { useEffect, useMemo, useState } from 'react';
import { useStore } from '../store';
import { Layout } from '../components/Layout';
import { TerminalView } from '../components/TerminalView';
import { CodeRunner } from '../components/CodeRunner';
import { NetworkSim } from '../components/NetworkSim';
import { RichText } from '../components/RichText';
import { CTF, checkFlag } from '../data/ctf';
import { PROJECTS } from '../data/projects';
import { INCIDENT_LOGS } from '../data/incident';
import { phaseById, skillById } from '../data/curriculum';
import { sha256Hex } from '../data/ctf';
import { parseIp, prefixToMask, ipToString } from '../engine/network';
import { mastery, MASTERY_UNLOCK } from '../engine/adaptive';

// ---------------- Terminal ----------------
export function TerminalPage() {
  return (
    <Layout title="Terminal interactiva" wide>
      <h1>Terminal interactiva</h1>
      <p className="lead">Una shell tipo Bash <strong>simulada</strong> sobre un sistema de archivos en memoria. Nada de lo que escribas aquí se ejecuta en tu computador: puedes equivocarte sin miedo.</p>
      <div className="grid" style={{ gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 1fr)' }}>
        <TerminalView height={460} />
        <div className="card flat">
          <strong>Para empezar</strong>
          <ul className="small" style={{ paddingLeft: 18 }}>
            <li><code>help</code> — lista de comandos disponibles</li>
            <li><code>man ls</code> — manual pedagógico de un comando</li>
            <li><code>explain ls -la /etc</code> — descompone una línea parte por parte</li>
            <li>↑ / ↓ — historial · Tab — autocompletar · Ctrl+L — limpiar</li>
          </ul>
          <strong>Retos sugeridos</strong>
          <ul className="small" style={{ paddingLeft: 18 }}>
            <li>Encuentra el archivo oculto de tu carpeta personal.</li>
            <li>Intenta leer <code>/etc/shadow</code> y lee con atención el error.</li>
            <li>Cuenta los intentos fallidos en <code>/var/log/auth.log</code>.</li>
            <li>Crea <code>clave.txt</code> y déjalo con permisos 600.</li>
          </ul>
          <div className="notice small">Limitaciones honestas: es un simulador educativo con ~35 comandos. No hay procesos reales, red ni editores de pantalla completa (usa <code>echo texto &gt; archivo</code>). <code>sudo</code> está deshabilitado a propósito.</div>
        </div>
      </div>
    </Layout>
  );
}

// ---------------- Editor ----------------
const EDITOR_STARTER = `# Editor libre de Python. Se ejecuta aislado en tu navegador:
# sin acceso a internet, a tus archivos ni a tu sistema. Límite: 6 segundos.

nombre = input("¿Cómo te llamas? ")
print("Hola,", nombre)

for i in range(3):
    print("Vuelta", i)
`;

export function EditorPage() {
  return (
    <Layout title="Editor de código" wide>
      <h1>Editor de código</h1>
      <p className="lead">Python real (CPython compilado a WebAssembly con Pyodide) ejecutándose en un <em>Web Worker</em> aislado. Tu código se guarda automáticamente en este navegador.</p>
      <div className="grid" style={{ gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 1fr)' }}>
        <div className="card"><CodeRunner storageKey="editor-libre" starter={EDITOR_STARTER} showStdinEditor stdin={['Ana']} /></div>
        <div className="card flat small">
          <strong>Aislamiento aplicado</strong>
          <ul style={{ paddingLeft: 18 }}>
            <li>Se ejecuta en un hilo separado (Web Worker), sin acceso a la página ni a tus datos.</li>
            <li>Se eliminan <code>fetch</code>, <code>XMLHttpRequest</code>, <code>WebSocket</code> e <code>importScripts</code> antes de ejecutar tu código: no hay red.</li>
            <li>El sistema de archivos es virtual y vive en memoria: no toca tu disco.</li>
            <li>Si tarda más de 6 s (por ejemplo, un bucle infinito) el proceso se termina y se reinicia.</li>
          </ul>
          <strong>Disponible</strong>
          <p>Biblioteca estándar de Python y el módulo <code>labdb</code> solo en ejercicios de bases de datos. No se pueden instalar paquetes externos.</p>
          <strong>Primera ejecución</strong>
          <p>La primera vez se descargan ~10 MB del intérprete desde este mismo servidor; después queda en caché.</p>
        </div>
      </div>
    </Layout>
  );
}

// ---------------- Redes ----------------
export function NetworkPage() {
  return (
    <Layout title="Simulador de redes" wide>
      <h1>Simulador de redes</h1>
      <p className="lead">Un modelo educativo de capas 2, 3, 4 y 7: ARP, ICMP (ping), DNS, TCP y HTTP. Edita IP, máscaras, puertas de enlace y cables; luego sigue cada paquete paso a paso.</p>
      <div className="notice small" style={{ marginBottom: 12 }}>Es una simulación simplificada: no envía tráfico real ni analiza redes ajenas. Omite detalles como tablas de enrutamiento complejas, NAT, VLAN o retransmisiones TCP. Para resolver la red con fallos y que cuente como misión, ve a la <a href="#/laboratorios/m3">Misión 3</a>.</div>
      <div className="card"><NetworkSim /></div>
    </Layout>
  );
}

// ---------------- CTF ----------------
export function CtfPage() {
  const { progress, update, toast } = useStore();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<Record<string, boolean>>({});
  const [hints, setHints] = useState<Record<string, number>>({});
  const points = CTF.filter((c) => progress.ctfSolved[c.id]).reduce((a, c) => a + c.points, 0);
  const submit = async (id: string) => {
    const ok = await checkFlag(id, answers[id] ?? '');
    setResult({ ...result, [id]: ok });
    if (ok && !progress.ctfSolved[id]) { update((p) => ({ ...p, ctfSolved: { ...p.ctfSolved, [id]: Date.now() } })); toast('🚩 Desafío resuelto'); }
  };
  return (
    <Layout title="Desafíos y CTF educativos">
      <h1>Desafíos y CTF educativos</h1>
      <p className="lead">Retos cortos que se resuelven completamente dentro de la plataforma (terminal simulada, editor, lecciones). Puntos obtenidos: <strong>{points}</strong> / {CTF.reduce((a, c) => a + c.points, 0)}.</p>
      <div className="notice small">Las respuestas se comparan por su huella SHA-256 para que no aparezcan en la interfaz, pero esto NO es un mecanismo de seguridad: el código que descarga tu navegador las contiene. Es un CTF de aprendizaje, no una competencia.</div>
      <div className="grid c2" style={{ marginTop: 14 }}>
        {CTF.map((c) => {
          const solved = !!progress.ctfSolved[c.id];
          const h = hints[c.id] ?? 0;
          return (
            <div key={c.id} className="card">
              <div className="row" style={{ marginBottom: 6 }}><span className="tag info">{c.category}</span><span className="tag">{c.points} pts</span>{solved && <span className="tag ok">Resuelto</span>}</div>
              <h3 style={{ margin: '0 0 6px' }}>{c.title}</h3>
              <p className="small">{c.statement}</p>
              {c.data && <div className="console mono small" style={{ wordBreak: 'break-all' }}>{c.data}</div>}
              {c.where && <div className="small" style={{ marginTop: 6 }}>Dónde trabajar: <a href={`#${c.where.route}`}>{c.where.label}</a></div>}
              {c.hints.slice(0, h).map((x, i) => <div key={i} className="hint small">Pista {i + 1}: {x}</div>)}
              <div className="row" style={{ marginTop: 8 }}>
                <input type="text" className="mono" placeholder="Respuesta" value={answers[c.id] ?? ''} onChange={(e) => setAnswers({ ...answers, [c.id]: e.target.value })} onKeyDown={(e) => { if (e.key === 'Enter') submit(c.id); }} style={{ flex: 1, minWidth: 140 }} aria-label={`Respuesta ${c.title}`} />
                <button type="button" className="btn primary small" onClick={() => submit(c.id)}>Enviar</button>
                {h < c.hints.length && <button type="button" className="btn ghost small" onClick={() => setHints({ ...hints, [c.id]: h + 1 })}>Pista</button>}
              </div>
              {c.id in result && <div className={`feedback ${result[c.id] ? 'ok' : 'bad'}`}>{result[c.id] ? 'Correcto.' : 'No es correcto. Revisa mayúsculas/espacios irrelevantes: se ignoran. Prueba una pista.'}</div>}
              {(solved || result[c.id]) && <div className="notice ok small" style={{ marginTop: 8 }}><strong>Lo que aprendiste:</strong> {c.learn}</div>}
            </div>
          );
        })}
      </div>
    </Layout>
  );
}

// ---------------- Forense ----------------
export function ForensicsPage() {
  const [text, setText] = useState('Evidencia: auth.log copiado el 2026-12-15 a las 09:00 por la analista A.');
  const [original, setOriginal] = useState<string | null>(null);
  const [current, setCurrent] = useState('');
  const [picked, setPicked] = useState<number[]>([]);
  useEffect(() => { sha256Hex(text).then(setCurrent); }, [text]);
  const timeline = picked.map((i) => INCIDENT_LOGS[i]).sort((a, b) => a.ts.localeCompare(b.ts));
  return (
    <Layout title="Análisis forense">
      <h1>Análisis forense</h1>
      <p className="lead">La informática forense busca responder qué pasó, cuándo y cómo, con evidencia que se pueda demostrar íntegra. Aquí practicas dos bases: la integridad de la evidencia (hash) y la reconstrucción de una cronología.</p>

      <section className="card" style={{ marginTop: 14 }}>
        <h2 style={{ marginTop: 0 }}>1. Integridad de la evidencia con SHA-256</h2>
        <RichText text="Un [[hash]] es una huella digital del contenido: si cambia un solo carácter, la huella cambia por completo. Por eso, al adquirir evidencia se registra su hash; más tarde, recalcularlo demuestra que nadie la alteró (parte de la **cadena de custodia**)." />
        <label className="field" style={{ marginTop: 10 }}>Contenido de la evidencia (texto de ejemplo)<textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} /></label>
        <div className="mono small" style={{ marginTop: 6, wordBreak: 'break-all' }}>SHA-256 actual: {current}</div>
        <div className="row" style={{ marginTop: 8 }}>
          <button type="button" className="btn small" onClick={() => setOriginal(current)}>Registrar hash como «adquisición»</button>
          {original && <span className={`tag ${original === current ? 'ok' : 'warn'}`}>{original === current ? '✅ Coincide con lo adquirido: íntegra' : '⚠ No coincide: la evidencia cambió después de adquirirla'}</span>}
        </div>
        <div className="small muted" style={{ marginTop: 6 }}>Prueba: registra el hash, cambia un solo carácter y observa. El cálculo es real (Web Crypto API del navegador).</div>
      </section>

      <section className="card" style={{ marginTop: 14 }}>
        <h2 style={{ marginTop: 0 }}>2. Construye una cronología</h2>
        <p className="small muted">Selecciona las líneas (sintéticas) que forman parte de la intrusión. Se ordenarán por hora para formar la línea de tiempo. Compara después con la <a href="#/laboratorios/m4">Misión 4</a>.</p>
        <div className="grid c2">
          <div style={{ maxHeight: 380, overflow: 'auto' }}>
            {INCIDENT_LOGS.map((l, i) => (
              <label key={i} className="logline" style={{ display: 'flex', gap: 6, cursor: 'pointer' }}>
                <input type="checkbox" checked={picked.includes(i)} onChange={(e) => setPicked(e.target.checked ? [...picked, i] : picked.filter((x) => x !== i))} />
                <span><span className="faint">{l.ts}</span> {l.text}</span>
              </label>
            ))}
          </div>
          <div>
            <strong className="small">Cronología ({timeline.length} eventos)</strong>
            <ol className="small" style={{ paddingLeft: 18 }}>{timeline.map((l, i) => <li key={i}><span className="mono">{l.ts.slice(11)}</span> — {l.text}</li>)}</ol>
            {!timeline.length && <div className="small faint">Aún no seleccionas eventos.</div>}
          </div>
        </div>
      </section>
      <div className="notice warn" style={{ marginTop: 14 }}>Pendiente (planificado): adquisición de imágenes de disco, análisis de memoria y artefactos de sistema. Requieren laboratorios con máquinas virtuales que esta versión no incluye.</div>
    </Layout>
  );
}

// ---------------- Blue Team ----------------
export function BlueTeamPage() {
  const ph = phaseById('f7')!;
  const [pattern, setPattern] = useState('Failed password');
  const [threshold, setThreshold] = useState(3);
  const alerts = useMemo(() => {
    const count: Record<string, number> = {};
    for (const l of INCIDENT_LOGS) {
      if (!pattern || !l.text.toLowerCase().includes(pattern.toLowerCase())) continue;
      const ip = l.text.match(/\b(\d{1,3}(?:\.\d{1,3}){3})\b/)?.[1] ?? '(sin IP)';
      count[ip] = (count[ip] ?? 0) + 1;
    }
    return Object.entries(count).sort((a, b) => b[1] - a[1]).map(([ip, n]) => ({ ip, n, alert: n >= threshold }));
  }, [pattern, threshold]);
  return (
    <Layout title="Blue Team">
      <div className="hero"><div className="tag">Fase 7</div><h1 style={{ marginTop: 8 }}>{ph.title}</h1><p className="lead">{ph.why}</p></div>
      <section className="card">
        <h2 style={{ marginTop: 0 }}>Laboratorio: tu primera regla de detección</h2>
        <RichText text="Un [[siem]] reúne registros y aplica **reglas**: «si el patrón X aparece N veces desde la misma IP, genera una alerta». Ajusta la regla y observa el compromiso entre detectar todo (muchos falsos positivos) y detectar poco (ataques que pasan desapercibidos)." />
        <div className="row" style={{ marginTop: 10 }}>
          <label className="field">Patrón a buscar<input type="text" className="mono" value={pattern} onChange={(e) => setPattern(e.target.value)} /></label>
          <label className="field">Umbral (veces por IP)<input type="number" min={1} max={10} value={threshold} onChange={(e) => setThreshold(Math.max(1, Number(e.target.value)))} /></label>
        </div>
        <table className="small" style={{ marginTop: 10, borderCollapse: 'collapse', width: '100%' }}>
          <thead><tr><th style={{ textAlign: 'left' }}>IP</th><th style={{ textAlign: 'left' }}>Coincidencias</th><th style={{ textAlign: 'left' }}>Resultado</th></tr></thead>
          <tbody>{alerts.map((a) => <tr key={a.ip}><td className="mono">{a.ip}</td><td>{a.n}</td><td>{a.alert ? <span className="tag warn">🚨 Alerta</span> : <span className="tag">Sin alerta</span>}</td></tr>)}</tbody>
        </table>
        {!alerts.length && <div className="small faint">Ninguna línea coincide con el patrón.</div>}
        <div className="small muted" style={{ marginTop: 8 }}>Prueba: con umbral 1 también alerta 198.51.100.77 (un solo fallo, probablemente un error de tipeo): eso es un falso positivo. Prueba el patrón <code>sudo</code> o <code>Accepted</code>.</div>
      </section>
      <h2>Práctica relacionada</h2>
      <div className="row"><a className="btn" href="#/laboratorios/m4">Misión 4: Investigar un incidente</a><a className="btn" href="#/laboratorios/m7">Misión 7: Rastro en los registros</a><a className="btn" href="#/forense">Análisis forense</a><a className="btn" href="#/proyectos/p-logs">Proyecto: analizador de registros</a></div>
      <h2>Temario de la fase</h2>
      <ol className="rich">{ph.syllabus.map((s) => <li key={s}>{s}</li>)}</ol>
    </Layout>
  );
}

// ---------------- Ofensiva autorizada ----------------
function inCidr(ip: string, cidr: string): boolean | null {
  const [net, pre] = cidr.split('/');
  const a = parseIp(ip), n = parseIp(net), p = Number(pre);
  if (a === null || n === null || !(p >= 0 && p <= 32)) return null;
  const m = prefixToMask(p);
  return ((a & m) >>> 0) === ((n & m) >>> 0);
}

export function OffensivePage() {
  const ph = phaseById('f6')!;
  const [scope, setScope] = useState('10.20.30.64/27');
  const [target, setTarget] = useState('10.20.30.100');
  const r = inCidr(target, scope);
  const net = (() => { const [n, p] = scope.split('/'); const a = parseIp(n); const pp = Number(p); if (a === null || !(pp >= 0 && pp <= 32)) return null; const m = prefixToMask(pp); const base = (a & m) >>> 0; return { first: ipToString(base), last: ipToString((base | (~m >>> 0)) >>> 0) }; })();
  return (
    <Layout title="Seguridad ofensiva autorizada">
      <div className="hero"><div className="tag">Fase 6</div><h1 style={{ marginTop: 8 }}>{ph.title}</h1><p className="lead">{ph.why}</p></div>
      <div className="notice danger">Regla de oro: evaluar un sistema sin permiso escrito de su dueño es ilegal en la mayoría de los países, aunque «no hagas daño». Esta academia solo practica sobre laboratorios propios y simulados. No incluye herramientas para atacar sistemas reales.</div>
      <h2>Metodología de una evaluación profesional</h2>
      <div className="grid c3">
        {[
          ['1. Autorización y alcance', 'Contrato firmado: qué activos, qué técnicas, qué horario, quién es el contacto de emergencia.'],
          ['2. Reconocimiento', 'Inventariar los activos DENTRO del alcance y entender cómo funcionan.'],
          ['3. Identificación', 'Buscar debilidades, con herramientas y revisión manual.'],
          ['4. Validación', 'Confirmar con una prueba mínima y segura. Descartar falsos positivos.'],
          ['5. Impacto y severidad', 'Estimar qué podría pasar y qué tan fácil es, en ESTE contexto.'],
          ['6. Informe y remediación', 'Evidencia reproducible, riesgo explicado y correcciones concretas. Después, verificar la corrección.'],
        ].map(([t, d]) => <div key={t} className="card flat"><strong>{t}</strong><div className="small muted">{d}</div></div>)}
      </div>
      <section className="card" style={{ marginTop: 16 }}>
        <h2 style={{ marginTop: 0 }}>Herramienta: ¿este objetivo está dentro del alcance?</h2>
        <p className="small muted">Antes de tocar cualquier dirección, se comprueba que pertenece al rango autorizado. Un error aquí significa analizar un sistema ajeno.</p>
        <div className="row">
          <label className="field">Alcance autorizado (CIDR)<input type="text" className="mono" value={scope} onChange={(e) => setScope(e.target.value.trim())} /></label>
          <label className="field">IP objetivo<input type="text" className="mono" value={target} onChange={(e) => setTarget(e.target.value.trim())} /></label>
        </div>
        {net && <div className="small muted" style={{ marginTop: 6 }}>El rango cubre de <span className="mono">{net.first}</span> a <span className="mono">{net.last}</span> (incluye dirección de red y broadcast).</div>}
        <div className={`feedback ${r ? 'ok' : 'bad'}`}>{r === null ? 'Escribe una IP y un CIDR válidos (ej.: 10.20.30.64/27).' : r ? 'Dentro del alcance: autorizado según el contrato.' : 'FUERA del alcance: no está autorizado. Detente y consulta al cliente.'}</div>
      </section>
      <h2>Práctica relacionada</h2>
      <div className="row"><a className="btn" href="#/laboratorios/m5">Misión 5: Corregir una aplicación insegura</a><a className="btn" href="#/laboratorios/m6">Misión 6: Evaluación integral</a><a className="btn" href="#/ctf">CTF: Fuera del alcance</a></div>
      <h2>Temario de la fase</h2>
      <ol className="rich">{ph.syllabus.map((s) => <li key={s}>{s}</li>)}</ol>
    </Layout>
  );
}

// ---------------- Proyectos ----------------
export function ProjectsPage() {
  const { progress } = useStore();
  return (
    <Layout title="Proyectos prácticos">
      <h1>Proyectos prácticos</h1>
      <p className="lead">Proyectos de portafolio con objetivo, conocimientos previos, pasos, pruebas y criterios. Los marcados «disponible» se desarrollan y validan aquí mismo; los «planificados» muestran su diseño, aún sin laboratorio integrado.</p>
      <div className="grid c2" style={{ marginTop: 14 }}>
        {PROJECTS.map((p) => (
          <a key={p.id} href={`#/proyectos/${p.id}`} className="card" style={{ color: 'inherit', textDecoration: 'none' }}>
            <div className="row" style={{ marginBottom: 6 }}><span className="tag info">{p.level}</span>{p.status === 'disponible' ? <span className="tag ok">Disponible</span> : <span className="tag">Planificado</span>}{progress.projectsDone[p.id] && <span className="tag ok">Completado</span>}</div>
            <h3 style={{ margin: '0 0 4px' }}>{p.title}</h3>
            <div className="small muted">{p.goal}</div>
          </a>
        ))}
      </div>
    </Layout>
  );
}

export function ProjectPage({ id }: { id: string }) {
  const { progress, update, toast } = useStore();
  const p = PROJECTS.find((x) => x.id === id);
  if (!p) return <Layout title="Proyecto no encontrado"><h1>Proyecto no encontrado</h1><a href="#/proyectos">Volver</a></Layout>;
  const missing = p.requires.filter((r) => mastery(progress, r) < MASTERY_UNLOCK);
  return (
    <Layout title={p.title} wide>
      <a href="#/proyectos" className="small">← Proyectos</a>
      <div className="row" style={{ marginTop: 8 }}><span className="tag info">{p.level}</span>{p.status === 'disponible' ? <span className="tag ok">Disponible</span> : <span className="tag">Planificado</span>}</div>
      <h1>{p.title}</h1>
      <p className="lead">{p.goal}</p>
      {missing.length > 0 && <div className="notice warn">Conocimientos previos recomendados: {missing.map((r) => skillById(r)?.name ?? r).join(', ')}.</div>}
      <div className="grid c3" style={{ marginTop: 14 }}>
        <div className="card flat"><strong>Necesitas saber</strong><ul className="small" style={{ paddingLeft: 18 }}>{p.knowledge.map((k) => <li key={k}>{k}</li>)}</ul></div>
        <div className="card flat"><strong>Pasos</strong><ol className="small" style={{ paddingLeft: 18 }}>{p.steps.map((s) => <li key={s}><RichText text={s} /></li>)}</ol></div>
        <div className="card flat"><strong>Criterios de evaluación</strong><ul className="small" style={{ paddingLeft: 18 }}>{p.criteria.map((c) => <li key={c}>{c}</li>)}</ul></div>
      </div>
      {p.starter && p.tests ? (
        <div className="card" style={{ marginTop: 16 }}>
          <h2 style={{ marginTop: 0 }}>Desarrollo</h2>
          <CodeRunner storageKey={`project-${p.id}`} starter={p.starter} tests={p.tests} onResult={(o) => {
            if (o.allPassed && !progress.projectsDone[p.id]) { update((x) => ({ ...x, projectsDone: { ...x.projectsDone, [p.id]: Date.now() } })); toast('📦 Proyecto completado'); }
          }} />
        </div>
      ) : <div className="notice" style={{ marginTop: 16 }}>Este proyecto está planificado: su laboratorio y pruebas automáticas aún no están implementados en la plataforma.</div>}
    </Layout>
  );
}
