import { useEffect, useMemo, useRef, useState } from 'react';
import initSqlJs, { type Database } from 'sql.js';
import type { WidgetId } from '../types';
import { analyzeIp, toBinary, parseIp } from '../engine/network';
import { LAB_SCHEMA, SQLJS_WASM_URL } from '../engine/labdb';
import { tokenize } from '../engine/terminal/shell';
import { COMMAND_DOCS } from '../engine/terminal/manpages';
import { CodeEditor } from './CodeEditor';

export function Widget({ id }: { id: WidgetId }) {
  switch (id) {
    case 'computer-sim': return <ComputerSim />;
    case 'bits': return <Bits />;
    case 'path-explorer': return <PathExplorer />;
    case 'terminal-anatomy': return <TerminalAnatomy />;
    case 'permissions': return <Permissions />;
    case 'python-variables': return <PythonVariables />;
    case 'loop-tracer': return <LoopTracer />;
    case 'function-machine': return <FunctionMachine />;
    case 'packet-journey': return <PacketJourney />;
    case 'ip-analyzer': return <IpAnalyzer />;
    case 'cia-sorter': return <CiaSorter />;
    case 'sql-playground': return <SqlPlayground />;
    case 'sqli-demo': return <SqliDemo />;
  }
}

// ---------- Simulador de computador ----------
function ComputerSim() {
  const programs = [{ n: 'Navegador', mb: 1800 }, { n: 'Editor de texto', mb: 300 }, { n: 'Reproductor', mb: 600 }];
  const RAM = 4000;
  const [ram, setRam] = useState<{ n: string; mb: number }[]>([]);
  const [log, setLog] = useState<string[]>(['Computador encendido. La RAM está vacía; los programas están guardados en el disco.']);
  const [flash, setFlash] = useState('');
  const used = ram.reduce((a, p) => a + p.mb, 0);
  const pulse = (k: string) => { setFlash(k); setTimeout(() => setFlash(''), 500); };
  const open = (p: { n: string; mb: number }) => {
    if (ram.some((r) => r.n === p.n)) return;
    if (used + p.mb > RAM) { setLog((l) => [...l, `⚠️ No hay RAM suficiente para ${p.n}: el sistema tendría que usar el disco como memoria (swap) y todo iría muy lento.`]); return; }
    pulse('disk'); setTimeout(() => pulse('ram'), 400); setTimeout(() => pulse('cpu'), 800);
    setRam((r) => [...r, p]);
    setLog((l) => [...l, `1) ${p.n} se lee del disco  2) se copia a la RAM (${p.mb} MB)  3) la CPU ejecuta sus instrucciones.`]);
  };
  return (
    <div className="widget">
      <div className="grid c3">
        <div className={`sim-box ${flash === 'disk' ? 'flash' : ''}`}><strong>💾 Disco (permanente)</strong><div>{programs.map((p) => <span key={p.n} className="pill">{p.n}</span>)}<span className="pill">mis_documentos/</span></div></div>
        <div className={`sim-box ${flash === 'ram' ? 'flash' : ''}`}><strong>⚡ RAM (volátil)</strong> <span className="small muted">{used}/{RAM} MB</span>
          <div className="progress-bar" style={{ margin: '6px 0' }}><div style={{ width: `${(used / RAM) * 100}%` }} /></div>
          <div>{ram.map((p) => <span key={p.n} className="pill">{p.n}</span>)}</div></div>
        <div className={`sim-box ${flash === 'cpu' ? 'flash' : ''}`}><strong>🧠 CPU</strong><div className="small muted">{ram.length ? `Ejecutando instrucciones de: ${ram.map((r) => r.n).join(', ')}` : 'Esperando instrucciones'}</div></div>
      </div>
      <div className="row" style={{ marginTop: 12 }}>
        {programs.map((p) => <button key={p.n} className="btn small" type="button" onClick={() => open(p)}>Abrir {p.n}</button>)}
        <button className="btn small ghost" type="button" onClick={() => { setRam([]); setLog((l) => [...l, '🔌 Apagado: la RAM se vació por completo. Lo que no estaba guardado en el disco se perdió. El disco conserva todo.']); }}>Apagar</button>
      </div>
      <div className="small" style={{ marginTop: 10 }}>{log.slice(-3).map((l, i) => <div key={i}>• {l}</div>)}</div>
    </div>
  );
}

// ---------- Bits ----------
function Bits() {
  const [v, setV] = useState(65);
  const weights = [128, 64, 32, 16, 8, 4, 2, 1];
  const ch = v >= 32 && v < 127 ? String.fromCharCode(v) : '(no imprimible)';
  return (
    <div className="widget">
      <div className="bits">
        {weights.map((w) => {
          const on = (v & w) !== 0;
          return <button key={w} type="button" className={`bit ${on ? 'on' : ''}`} onClick={() => setV(v ^ w)} aria-pressed={on} aria-label={`bit de valor ${w}`}><div className="w">{w}</div><div className="v">{on ? 1 : 0}</div></button>;
        })}
      </div>
      <div className="grid c4" style={{ marginTop: 14 }}>
        <div><div className="stat-label">Binario</div><div className="stat mono">{v.toString(2).padStart(8, '0')}</div></div>
        <div><div className="stat-label">Decimal</div><div className="stat mono">{v}</div></div>
        <div><div className="stat-label">Hexadecimal</div><div className="stat mono">0x{v.toString(16).toUpperCase().padStart(2, '0')}</div></div>
        <div><div className="stat-label">Carácter ASCII</div><div className="stat mono">{ch}</div></div>
      </div>
      <div className="small muted" style={{ marginTop: 8 }}>Suma de los bits encendidos: {weights.filter((w) => v & w).join(' + ') || '0'} = {v}</div>
      <div className="row" style={{ marginTop: 8 }}>
        <label className="small muted">Escribe un número (0–255): <input type="number" min={0} max={255} value={v} onChange={(e) => setV(Math.max(0, Math.min(255, Number(e.target.value) || 0)))} style={{ width: 100 }} /></label>
      </div>
    </div>
  );
}

// ---------- Explorador de rutas ----------
const TREE: Record<string, string[]> = {
  '/': ['etc/', 'home/', 'var/', 'tmp/'],
  '/etc/': ['hostname', 'passwd'],
  '/home/': ['estudiante/'],
  '/home/estudiante/': ['documentos/', 'proyectos/', 'bienvenida.txt'],
  '/home/estudiante/documentos/': ['notas.txt', 'lista.txt'],
  '/home/estudiante/proyectos/': [],
  '/var/': ['log/', 'www/'],
  '/var/log/': ['auth.log', 'syslog'],
  '/var/www/': ['index.html'],
  '/tmp/': [],
};
function relative(from: string, to: string): string {
  const a = from.split('/').filter(Boolean);
  const b = to.split('/').filter(Boolean);
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  const up = a.slice(i).map(() => '..');
  const r = [...up, ...b.slice(i)].join('/');
  return r || '.';
}
function PathExplorer() {
  const [cwd, setCwd] = useState('/home/estudiante/');
  const [target, setTarget] = useState<string | null>(null);
  const render = (dir: string, depth: number): React.ReactNode =>
    (TREE[dir] ?? []).map((name) => {
      const full = dir + name;
      const isDir = name.endsWith('/');
      return (
        <div key={full} style={{ paddingLeft: depth * 16 }}>
          <button type="button" className="btn small ghost" style={{ border: 0, padding: '2px 6px', fontWeight: cwd === full ? 800 : 400, color: target === full ? 'var(--accent-2)' : undefined }}
            onClick={() => (isDir ? setCwd(full) : setTarget(full))}>
            {isDir ? '📁' : '📄'} {name}{cwd === full ? '  ← estás aquí' : ''}
          </button>
          {isDir && render(full, depth + 1)}
        </div>
      );
    });
  return (
    <div className="widget">
      <div className="grid c2">
        <div className="mono small"><button type="button" className="btn small ghost" style={{ border: 0 }} onClick={() => setCwd('/')}>📁 / {cwd === '/' ? ' ← estás aquí' : ''}</button>{render('/', 1)}</div>
        <div>
          <div className="stat-label">Carpeta actual (pwd)</div><div className="mono" style={{ marginBottom: 10 }}>{cwd === '/' ? '/' : cwd.replace(/\/$/, '')}</div>
          <div className="small muted">Clic en una carpeta para pararte en ella; clic en un archivo para ver sus rutas.</div>
          {target && (
            <div style={{ marginTop: 12 }}>
              <div className="stat-label">Ruta absoluta</div><div className="mono">{target}</div>
              <div className="stat-label" style={{ marginTop: 8 }}>Ruta relativa desde donde estás</div><div className="mono">{relative(cwd, target)}</div>
              <div className="small muted" style={{ marginTop: 8 }}>Cada «..» sube un nivel. La absoluta funciona desde cualquier lugar; la relativa depende de tu carpeta actual.</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ---------- Anatomía de un comando ----------
function TerminalAnatomy() {
  const [line, setLine] = useState('ls -la /var/log');
  let parts: { t: string; kind: string; desc: string }[] = [];
  try {
    let expectCmd = true;
    let doc: (typeof COMMAND_DOCS)[string] | undefined;
    parts = tokenize(line, { HOME: '/home/estudiante' }).map((tk) => {
      if (tk.kind === 'op') { expectCmd = tk.value === '|' || tk.value === ';' || tk.value === '&&'; return { t: tk.value, kind: 'operador', desc: tk.value === '|' ? 'tubería' : tk.value.startsWith('>') ? 'redirección' : 'separador' }; }
      if (expectCmd) { expectCmd = false; doc = COMMAND_DOCS[tk.value]; return { t: tk.value, kind: 'comando', desc: doc?.summary ?? 'comando desconocido en el simulador' }; }
      if (tk.value.startsWith('-')) return { t: tk.value, kind: 'opción', desc: doc?.options?.[tk.value] ?? 'modifica cómo actúa el comando' };
      return { t: tk.value, kind: 'argumento', desc: tk.value.startsWith('/') ? 'ruta absoluta' : 'dato o ruta relativa' };
    });
  } catch (e) { parts = [{ t: '⚠', kind: 'error', desc: (e as Error).message }]; }
  const color: Record<string, string> = { comando: 'var(--accent)', opción: 'var(--warn)', argumento: 'var(--accent-2)', operador: 'var(--info)', error: 'var(--danger)' };
  return (
    <div className="widget">
      <input type="text" className="mono" value={line} onChange={(e) => setLine(e.target.value)} aria-label="Comando a analizar" spellCheck={false} />
      <div className="row" style={{ marginTop: 12, alignItems: 'stretch' }}>
        {parts.map((p, i) => (
          <div key={i} className="card flat" style={{ padding: 10, borderColor: color[p.kind], minWidth: 120 }}>
            <div className="mono" style={{ fontWeight: 700, color: color[p.kind] }}>{p.t}</div>
            <div className="small" style={{ textTransform: 'uppercase', letterSpacing: '0.05em' }}>{p.kind}</div>
            <div className="small muted">{p.desc}</div>
          </div>
        ))}
      </div>
      <div className="row small muted" style={{ marginTop: 10 }}>Prueba: <code>cat /etc/hostname</code> <code>grep -i failed /var/log/auth.log</code> <code>sort lista.txt | uniq -c</code></div>
    </div>
  );
}

// ---------- Permisos ----------
function Permissions() {
  const [mode, setMode] = useState(0o644);
  const who = ['Propietario (u)', 'Grupo (g)', 'Otros (o)'];
  const perms = [['r', 4, 'leer'], ['w', 2, 'escribir'], ['x', 1, 'ejecutar']] as const;
  const str = [6, 3, 0].map((s) => perms.map(([c, b]) => ((mode >> s) & b ? c : '-')).join('')).join('');
  const warn = (mode & 0o002) !== 0 ? 'Cualquier usuario del sistema puede MODIFICAR este archivo: casi nunca es lo que quieres.' : (mode & 0o004) !== 0 ? 'Cualquier usuario puede leerlo. Correcto para archivos públicos; nunca para claves o secretos.' : 'Nadie fuera del propietario y su grupo tiene acceso.';
  return (
    <div className="widget">
      <table>
        <thead><tr><th></th>{perms.map(([c, b, d]) => <th key={c}>{c} = {b} ({d})</th>)}<th>Octal</th></tr></thead>
        <tbody>
          {[6, 3, 0].map((s, i) => (
            <tr key={s}><td>{who[i]}</td>
              {perms.map(([c, b]) => <td key={c}><input type="checkbox" checked={((mode >> s) & b) !== 0} onChange={() => setMode(mode ^ (b << s))} aria-label={`${who[i]} ${c}`} /></td>)}
              <td className="mono">{(mode >> s) & 7}</td></tr>
          ))}
        </tbody>
      </table>
      <div className="grid c3" style={{ marginTop: 12 }}>
        <div><div className="stat-label">ls -l muestra</div><div className="stat mono">-{str}</div></div>
        <div><div className="stat-label">Modo octal</div><div className="stat mono">{mode.toString(8).padStart(3, '0')}</div></div>
        <div><div className="stat-label">Comando</div><div className="mono" style={{ marginTop: 8 }}>chmod {mode.toString(8).padStart(3, '0')} archivo</div></div>
      </div>
      <div className={`notice ${(mode & 0o002) ? 'danger' : (mode & 0o004) ? 'warn' : 'ok'}`} style={{ marginTop: 10 }}>{warn}</div>
    </div>
  );
}

// ---------- Variables de Python paso a paso ----------
function PythonVariables() {
  const steps = [
    { line: 'nombre = "Ana"', vars: { nombre: '"Ana"  (str)' }, out: '' },
    { line: 'intentos = 0', vars: { nombre: '"Ana"  (str)', intentos: '0  (int)' }, out: '' },
    { line: 'intentos = intentos + 1', vars: { nombre: '"Ana"  (str)', intentos: '1  (int)' }, out: '', note: 'Primero se calcula la derecha (0 + 1) y después se guarda el resultado en la caja.' },
    { line: 'bloqueado = intentos >= 3', vars: { nombre: '"Ana"  (str)', intentos: '1  (int)', bloqueado: 'False  (bool)' }, out: '', note: '1 >= 3 es falso: se guarda False.' },
    { line: 'print(f"{nombre}: {intentos} intento(s)")', vars: { nombre: '"Ana"  (str)', intentos: '1  (int)', bloqueado: 'False  (bool)' }, out: 'Ana: 1 intento(s)', note: 'La f-string reemplaza cada {variable} por su valor.' },
  ];
  const [i, setI] = useState(0);
  const s = steps[i];
  return (
    <div className="widget">
      <div className="grid c2">
        <div className="rich"><pre><code>{steps.map((st, j) => `${j === i ? '➜' : ' '} ${j + 1}  ${st.line}`).join('\n')}</code></pre></div>
        <div>
          <div className="stat-label">Memoria (cajas)</div>
          {Object.entries(s.vars).map(([k, v]) => <div key={k} className="sim-box" style={{ minHeight: 0, margin: '6px 0' }}><span className="mono"><strong>{k}</strong> → {v}</span></div>)}
          <div className="stat-label" style={{ marginTop: 8 }}>Pantalla</div>
          <div className="console">{s.out}</div>
          {'note' in s && s.note && <div className="small muted" style={{ marginTop: 6 }}>{s.note}</div>}
        </div>
      </div>
      <div className="row" style={{ marginTop: 10 }}>
        <button className="btn small" type="button" disabled={i === 0} onClick={() => setI(i - 1)}>← Anterior</button>
        <button className="btn small primary" type="button" disabled={i === steps.length - 1} onClick={() => setI(i + 1)}>Ejecutar siguiente línea →</button>
      </div>
    </div>
  );
}

// ---------- Bucle for paso a paso ----------
const LOOP_CODE = [
  'registro = ["OK ana", "FALLO root", "OK beto", "FALLO root", "FALLO admin"]',
  'fallos = 0',
  'for linea in registro:',
  '    if linea.startswith("FALLO"):',
  '        fallos = fallos + 1',
  'print("Fallos:", fallos)',
];
const LOOP_DATA = ['OK ana', 'FALLO root', 'OK beto', 'FALLO root', 'FALLO admin'];

interface LoopStep { line: number; vuelta: number | null; linea: string | null; fallos: number | null; out: string; note: string }

/** Genera la traza de ejecución real del programa de ejemplo, línea por línea. */
export function loopTrace(): LoopStep[] {
  const st: LoopStep[] = [];
  st.push({ line: 0, vuelta: null, linea: null, fallos: null, out: '', note: 'Se crea la lista registro con 5 elementos (5 líneas de un registro ficticio).' });
  let fallos = 0;
  st.push({ line: 1, vuelta: null, linea: null, fallos, out: '', note: 'El contador empieza en 0 ANTES del bucle. Si lo pusieras dentro, se reiniciaría en cada vuelta.' });
  LOOP_DATA.forEach((l, i) => {
    st.push({ line: 2, vuelta: i + 1, linea: l, fallos, out: '', note: `Vuelta ${i + 1}: for toma el siguiente elemento de la lista y lo guarda en linea = "${l}".` });
    const f = l.startsWith('FALLO');
    st.push({ line: 3, vuelta: i + 1, linea: l, fallos, out: '', note: `¿"${l}" empieza con "FALLO"? → ${f ? 'True: se entra al bloque.' : 'False: se salta el bloque y se vuelve al for.'}` });
    if (f) { fallos++; st.push({ line: 4, vuelta: i + 1, linea: l, fallos, out: '', note: `Se calcula fallos + 1 y se guarda: fallos pasa a ${fallos}.` }); }
  });
  st.push({ line: 2, vuelta: null, linea: 'FALLO admin', fallos, out: '', note: 'No quedan elementos: el bucle termina. Python sigue con la primera línea SIN sangría después del for.' });
  st.push({ line: 5, vuelta: null, linea: 'FALLO admin', fallos, out: `Fallos: ${fallos}`, note: 'Se muestra el resultado una sola vez, porque print está fuera del bucle (sin sangría).' });
  return st;
}

function LoopTracer() {
  const steps = useMemo(loopTrace, []);
  const [i, setI] = useState(0);
  const s = steps[i];
  return (
    <div className="widget">
      <div className="grid c2">
        <div className="rich"><pre><code>{LOOP_CODE.map((l, j) => `${j === s.line ? '➜' : ' '} ${j + 1}  ${l}`).join('\n')}</code></pre></div>
        <div>
          <div className="row">
            <span className="pill">Vuelta: {s.vuelta ?? '—'}</span>
            <span className="pill mono">linea = {s.linea === null ? '—' : `"${s.linea}"`}</span>
            <span className="pill mono">fallos = {s.fallos ?? '—'}</span>
          </div>
          <div className="stat-label" style={{ marginTop: 8 }}>Lista registro</div>
          <div className="row">{LOOP_DATA.map((l, j) => <span key={j} className="pill mono" style={{ outline: s.vuelta === j + 1 ? '2px solid var(--accent-2)' : undefined }}>{l}</span>)}</div>
          <div className="stat-label" style={{ marginTop: 8 }}>Pantalla</div>
          <div className="console">{s.out}</div>
          <div className="small muted" style={{ marginTop: 6 }}>{s.note}</div>
        </div>
      </div>
      <div className="row" style={{ marginTop: 10 }}>
        <button className="btn small" type="button" disabled={i === 0} onClick={() => setI(i - 1)}>← Anterior</button>
        <button className="btn small primary" type="button" disabled={i === steps.length - 1} onClick={() => setI(i + 1)}>Siguiente paso →</button>
        <button className="btn small ghost" type="button" onClick={() => setI(0)}>↺ Reiniciar</button>
        <span className="small faint">Paso {i + 1} de {steps.length}</span>
      </div>
    </div>
  );
}

// ---------- Máquina de funciones ----------
function FunctionMachine() {
  const [intentos, setIntentos] = useState(4);
  const [usarUmbral, setUsarUmbral] = useState(false);
  const [umbral, setUmbral] = useState(5);
  const [paso, setPaso] = useState(0);
  const u = usarUmbral ? umbral : 3;
  const llamada = usarUmbral ? `clasificar(${intentos}, ${umbral})` : `clasificar(${intentos})`;
  const ret = intentos >= u ? 'ALERTA' : 'NORMAL';
  const code = [
    'def clasificar(intentos, umbral=3):',
    '    if intentos >= umbral:',
    '        return "ALERTA"',
    '    return "NORMAL"',
    '',
    `resultado = ${llamada}`,
    'print(resultado)',
  ];
  const pasos = [
    { line: 0, local: null, global: '(nada aún)', out: '', note: 'Al leer def, Python solo GUARDA la receta con el nombre clasificar. Todavía no ejecuta nada de su interior.' },
    { line: 5, local: null, global: 'clasificar → <función>', out: '', note: `Llamada: ${llamada}. El programa «salta» al interior de la función.` },
    { line: 0, local: { intentos: String(intentos), umbral: `${u}${usarUmbral ? '' : '  (valor por defecto)'}` }, global: 'clasificar → <función>', out: '', note: `Se crea un espacio LOCAL. Cada parámetro recibe el argumento en el mismo orden${usarUmbral ? '' : '; umbral no se entregó, así que usa su valor por defecto 3'}.` },
    { line: 1, local: { intentos: String(intentos), umbral: String(u) }, global: 'clasificar → <función>', out: '', note: `¿${intentos} >= ${u}? → ${intentos >= u ? 'True' : 'False'}.` },
    { line: intentos >= u ? 2 : 3, local: { intentos: String(intentos), umbral: String(u) }, global: 'clasificar → <función>', out: '', note: `return "${ret}": la función termina AQUÍ y entrega ese valor a quien la llamó. Lo que haya debajo no se ejecuta.` },
    { line: 5, local: null, global: `clasificar → <función>\nresultado → "${ret}"`, out: '', note: 'El espacio local desaparece (intentos y umbral ya no existen afuera). El valor devuelto se guarda en resultado.' },
    { line: 6, local: null, global: `clasificar → <función>\nresultado → "${ret}"`, out: ret, note: 'print muestra el valor. Observa: la función DEVOLVIÓ el texto; quien lo imprimió fue el programa principal.' },
  ];
  const s = pasos[Math.min(paso, pasos.length - 1)];
  return (
    <div className="widget">
      <div className="row" style={{ marginBottom: 10 }}>
        <label className="field">intentos<input type="number" min={0} max={99} value={intentos} onChange={(e) => { setIntentos(Math.max(0, Math.min(99, Number(e.target.value) || 0))); setPaso(0); }} style={{ width: 80 }} /></label>
        <label className="row small"><input type="checkbox" checked={usarUmbral} onChange={(e) => { setUsarUmbral(e.target.checked); setPaso(0); }} /> Entregar también umbral</label>
        {usarUmbral && <label className="field">umbral<input type="number" min={1} max={99} value={umbral} onChange={(e) => { setUmbral(Math.max(1, Math.min(99, Number(e.target.value) || 1))); setPaso(0); }} style={{ width: 80 }} /></label>}
      </div>
      <div className="grid c2">
        <div className="rich"><pre><code>{code.map((l, j) => `${j === s.line ? '➜' : ' '} ${j + 1}  ${l}`).join('\n')}</code></pre></div>
        <div>
          <div className="stat-label">Espacio global (programa principal)</div>
          <div className="sim-box mono small" style={{ minHeight: 0, whiteSpace: 'pre-wrap' }}>{s.global}</div>
          <div className="stat-label" style={{ marginTop: 8 }}>Espacio local de clasificar</div>
          <div className="sim-box mono small" style={{ minHeight: 0, borderStyle: s.local ? 'solid' : 'dashed' }}>{s.local ? Object.entries(s.local).map(([k, v]) => <div key={k}><strong>{k}</strong> → {v}</div>) : <span className="faint">(no existe ahora)</span>}</div>
          <div className="stat-label" style={{ marginTop: 8 }}>Pantalla</div>
          <div className="console">{s.out}</div>
          <div className="small muted" style={{ marginTop: 6 }}>{s.note}</div>
        </div>
      </div>
      <div className="row" style={{ marginTop: 10 }}>
        <button className="btn small" type="button" disabled={paso === 0} onClick={() => setPaso(paso - 1)}>← Anterior</button>
        <button className="btn small primary" type="button" disabled={paso >= pasos.length - 1} onClick={() => setPaso(paso + 1)}>Siguiente paso →</button>
        <span className="small faint">Paso {paso + 1} de {pasos.length}</span>
      </div>
    </div>
  );
}

// ---------- Viaje de un paquete ----------
function PacketJourney() {
  const hops = [
    { at: 0, label: 'Tu PC (cliente) crea la petición HTTP: "GET /"' },
    { at: 1, label: 'El switch/Wi-Fi la entrega al router de tu casa (misma red local)' },
    { at: 2, label: 'El router la envía a internet (otra red): pasa por routers de varios proveedores' },
    { at: 3, label: 'El servidor web recibe la petición en el puerto 443 y la procesa' },
    { at: 2, label: 'La respuesta "200 OK" vuelve por internet' },
    { at: 1, label: 'Tu router la entrega a tu PC' },
    { at: 0, label: 'El navegador muestra la página' },
  ];
  const nodes = ['💻 Tu PC', '📶 Router casa', '🌐 Internet', '🖥️ Servidor'];
  const [k, setK] = useState(-1);
  const timer = useRef<number | null>(null);
  const start = () => {
    setK(0);
    let i = 0;
    if (timer.current) clearInterval(timer.current);
    timer.current = window.setInterval(() => { i++; if (i >= hops.length) { clearInterval(timer.current!); return; } setK(i); }, 1100);
  };
  useEffect(() => () => { if (timer.current) clearInterval(timer.current); }, []);
  const pos = k >= 0 ? hops[k].at : -1;
  return (
    <div className="widget">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        {nodes.map((n, i) => <div key={n} className={`sim-box ${pos === i ? 'flash' : ''}`} style={{ minHeight: 0, flex: 1, textAlign: 'center' }}>{n}{pos === i && <div style={{ fontSize: 20 }}>✉️</div>}</div>)}
      </div>
      <div className="small" style={{ marginTop: 10, minHeight: 24 }}>{k >= 0 ? `Paso ${k + 1}/${hops.length}: ${hops[k].label}` : 'Pulsa el botón para enviar una petición.'}</div>
      <button className="btn small primary" type="button" onClick={start} style={{ marginTop: 8 }}>Enviar petición</button>
    </div>
  );
}

// ---------- Analizador IP ----------
function IpAnalyzer() {
  const [ip, setIp] = useState('192.168.1.130');
  const [prefix, setPrefix] = useState(24);
  const info = analyzeIp(ip, prefix);
  const n = parseIp(ip);
  return (
    <div className="widget">
      <div className="row">
        <label className="field" style={{ flex: 2 }}>Dirección IPv4<input type="text" className="mono" value={ip} onChange={(e) => setIp(e.target.value)} /></label>
        <label className="field" style={{ flex: 1 }}>Prefijo (/{prefix})<input type="range" min={8} max={30} value={prefix} onChange={(e) => setPrefix(Number(e.target.value))} /></label>
      </div>
      {!info || n === null ? <div className="notice warn" style={{ marginTop: 10 }}>Escribe una IPv4 válida: cuatro números de 0 a 255 separados por puntos.</div> : (
        <>
          <div className="mono small" style={{ marginTop: 12, overflowX: 'auto' }}>
            {toBinary(n).split('').map((c, i) => {
              const bitIndex = toBinary(n).slice(0, i + 1).replace(/\./g, '').length;
              return c === '.' ? <span key={i}>.</span> : <span key={i} style={{ color: bitIndex <= prefix ? 'var(--accent)' : 'var(--accent-2)', fontWeight: 700 }}>{c}</span>;
            })}
            <div className="faint">verde = bits de RED ({prefix}) · celeste = bits de EQUIPO ({32 - prefix})</div>
          </div>
          <div className="grid c3" style={{ marginTop: 12 }}>
            <div><div className="stat-label">Máscara</div><div className="mono">{info.mask}</div></div>
            <div><div className="stat-label">Red</div><div className="mono">{info.network}/{prefix}</div></div>
            <div><div className="stat-label">Broadcast</div><div className="mono">{info.broadcast}</div></div>
            <div><div className="stat-label">Rango de equipos</div><div className="mono">{info.firstHost} – {info.lastHost}</div></div>
            <div><div className="stat-label">Equipos posibles</div><div className="mono">{info.hosts.toLocaleString('es-CL')}</div></div>
            <div><div className="stat-label">Tipo</div><div className="small">{info.kind}</div></div>
          </div>
        </>
      )}
    </div>
  );
}

// ---------- Clasificador CIA ----------
const CIA_CARDS = [
  { t: 'Un empleado envía por error una planilla con sueldos a toda la empresa', a: 'C' },
  { t: 'Un virus cifra los archivos y pide rescate; nadie puede trabajar', a: 'D' },
  { t: 'Alguien cambia el número de cuenta de un proveedor en el sistema de pagos', a: 'I' },
  { t: 'Se corta la luz del centro de datos y no hay generador', a: 'D' },
  { t: 'Un atacante lee las contraseñas de una base de datos robada', a: 'C' },
  { t: 'Un estudiante modifica su nota en la plataforma del colegio', a: 'I' },
];
function CiaSorter() {
  const [ans, setAns] = useState<Record<number, string>>({});
  const names: Record<string, string> = { C: 'Confidencialidad', I: 'Integridad', D: 'Disponibilidad' };
  return (
    <div className="widget">
      {CIA_CARDS.map((c, i) => (
        <div key={i} className="spread" style={{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
          <span style={{ flex: 1, minWidth: 220 }}>{c.t}</span>
          <span className="row">
            {(['C', 'I', 'D'] as const).map((k) => (
              <button key={k} type="button" className={`btn small ${ans[i] === k ? (k === c.a ? 'primary' : '') : 'ghost'}`} style={ans[i] === k && k !== c.a ? { borderColor: 'var(--danger)' } : undefined} onClick={() => setAns({ ...ans, [i]: k })}>{names[k]}</button>
            ))}
            {ans[i] && <span>{ans[i] === c.a ? '✅' : '❌'}</span>}
          </span>
        </div>
      ))}
      <div className="small muted" style={{ marginTop: 8 }}>Aciertos: {CIA_CARDS.filter((c, i) => ans[i] === c.a).length}/{CIA_CARDS.length}. Si te equivocas, pregúntate: ¿se VIO algo que no debía (C), se CAMBIÓ algo (I) o algo DEJÓ DE FUNCIONAR (D)?</div>
    </div>
  );
}

// ---------- SQL (sql.js) ----------
let sqlPromise: Promise<Awaited<ReturnType<typeof initSqlJs>>> | null = null;
export function getSql() {
  if (!sqlPromise) sqlPromise = initSqlJs({ locateFile: () => SQLJS_WASM_URL });
  return sqlPromise;
}
export async function newLabDb(): Promise<Database> {
  const SQL = await getSql();
  const db = new SQL.Database();
  db.run(LAB_SCHEMA);
  return db;
}

function ResultTable({ columns, values }: { columns: string[]; values: unknown[][] }) {
  return (
    <div style={{ overflowX: 'auto' }}>
      <table><thead><tr>{columns.map((c) => <th key={c}>{c}</th>)}</tr></thead>
        <tbody>{values.map((r, i) => <tr key={i}>{r.map((v, j) => <td key={j} className="mono small">{String(v)}</td>)}</tr>)}</tbody></table>
    </div>
  );
}

function SqlPlayground() {
  const [db, setDb] = useState<Database | null>(null);
  const [q, setQ] = useState("SELECT usuario, rol, activo FROM usuarios WHERE activo = 1;");
  const [res, setRes] = useState<{ columns: string[]; values: unknown[][] }[] | null>(null);
  const [err, setErr] = useState('');
  useEffect(() => { newLabDb().then(setDb).catch((e) => setErr('No se pudo cargar SQLite: ' + e.message)); }, []);
  const run = () => {
    if (!db) return;
    try { setRes(db.exec(q)); setErr(''); } catch (e) { setErr((e as Error).message); setRes(null); }
  };
  return (
    <div className="widget">
      <div className="small muted" style={{ marginBottom: 8 }}>Tablas: <code>usuarios</code>(id, usuario, clave, rol, activo, email) · <code>productos</code>(id, nombre, precio, stock) · <code>pedidos</code>(id, usuario_id, producto_id, cantidad). Datos ficticios; puedes modificarlos y reiniciar.</div>
      <CodeEditor value={q} onChange={setQ} language="sql" onRun={run} ariaLabel="Consulta SQL" />
      <div className="row" style={{ marginTop: 8 }}>
        <button className="btn small primary" type="button" onClick={run} disabled={!db}>▶ Ejecutar consulta</button>
        <button className="btn small ghost" type="button" onClick={async () => { db?.close(); setDb(await newLabDb()); setRes(null); }}>↺ Reiniciar base de datos</button>
        <span className="small faint">{db ? 'SQLite (sql.js) en tu navegador' : 'Cargando SQLite…'}</span>
      </div>
      {err && <div className="notice danger" style={{ marginTop: 8 }}><strong>Error de SQL:</strong> <span className="mono">{err}</span></div>}
      {res && (res.length ? res.map((r, i) => <ResultTable key={i} {...r} />) : <div className="small muted" style={{ marginTop: 8 }}>Consulta ejecutada. No devolvió filas.</div>)}
    </div>
  );
}

// ---------- Demo de inyección SQL ----------
function SqliDemo() {
  const [db, setDb] = useState<Database | null>(null);
  const [u, setU] = useState('ana');
  const [p, setP] = useState('Ana#Lab2026');
  const [safe, setSafe] = useState(false);
  const [out, setOut] = useState<{ sql: string; params?: string[]; msg: string; ok: boolean; err?: string } | null>(null);
  useEffect(() => { newLabDb().then(setDb); }, []);
  const vulnSql = useMemo(() => `SELECT usuario, rol FROM usuarios WHERE usuario = '${u}' AND clave = '${p}'`, [u, p]);
  const login = () => {
    if (!db) return;
    const sql = safe ? 'SELECT usuario, rol FROM usuarios WHERE usuario = ? AND clave = ?' : vulnSql;
    try {
      const stmt = db.prepare(sql);
      if (safe) stmt.bind([u, p]);
      const rows: Record<string, unknown>[] = [];
      while (stmt.step()) rows.push(stmt.getAsObject());
      stmt.free();
      if (rows.length) {
        const r = rows[0];
        const flag = r.rol === 'admin' ? ' — Panel de administración del laboratorio. Código: LAB-FLAG-SQLI-7F3A' : '';
        setOut({ sql, params: safe ? [u, p] : undefined, ok: true, msg: `Bienvenido ${r.usuario} (rol: ${r.rol})${flag}. Filas devueltas: ${rows.length}.` });
      } else setOut({ sql, params: safe ? [u, p] : undefined, ok: false, msg: 'Credenciales incorrectas.' });
    } catch (e) {
      setOut({ sql, ok: false, msg: 'Error 500 — la aplicación falló al consultar la base de datos.', err: (e as Error).message });
    }
  };
  return (
    <div className="widget">
      <div className="notice" style={{ marginBottom: 10 }}>Aplicación <strong>TiendaLab</strong> — entorno de laboratorio local con datos ficticios. Tienes autorización para probarla. Esta técnica solo es legítima en sistemas propios o con permiso escrito.</div>
      <div className="grid c2">
        <div style={{ display: 'grid', gap: 8 }}>
          <label className="field">Usuario<input type="text" className="mono" value={u} onChange={(e) => setU(e.target.value)} spellCheck={false} /></label>
          <label className="field">Clave<input type="text" className="mono" value={p} onChange={(e) => setP(e.target.value)} spellCheck={false} /></label>
          <div className="row">
            <button className="btn primary small" type="button" onClick={login} disabled={!db}>Iniciar sesión</button>
            <label className="row small"><input type="checkbox" checked={safe} onChange={(e) => { setSafe(e.target.checked); setOut(null); }} /> Modo corregido (consulta parametrizada)</label>
          </div>
        </div>
        <div>
          <div className="stat-label">Consulta que recibe la base de datos</div>
          <div className="rich"><pre><code>{safe ? 'SELECT usuario, rol FROM usuarios WHERE usuario = ? AND clave = ?' : vulnSql}</code></pre></div>
          {safe && <div className="small muted">Parámetros enviados por separado: {JSON.stringify([u, p])}</div>}
          {!safe && /'/.test(u + p) && <div className="small" style={{ color: 'var(--warn)' }}>⚠ Observa cómo la comilla de tu entrada cambia la estructura de la consulta.</div>}
        </div>
      </div>
      {out && <div className={`feedback ${out.ok ? 'ok' : 'bad'}`}>{out.msg}{out.err && <div className="mono small" style={{ marginTop: 6 }}>Detalle interno (una aplicación real NO debería mostrarlo): {out.err}</div>}</div>}
    </div>
  );
}
