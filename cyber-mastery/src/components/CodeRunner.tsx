import { useEffect, useState } from 'react';
import { CodeEditor } from './CodeEditor';
import { python, explainPythonError, type PyResult, type PyStatus } from '../engine/python';
import { useStore } from '../store';

export interface RunOutcome { allPassed: boolean; result: PyResult }

export function CodeRunner({ storageKey, starter, tests, stdin, useDb, solution, onResult, showStdinEditor = false }: {
  storageKey: string;
  starter: string;
  tests?: string;
  stdin?: string[];
  useDb?: boolean;
  solution?: string;
  onResult?: (o: RunOutcome, code: string) => void;
  showStdinEditor?: boolean;
}) {
  const { progress, update, setTutorCtx } = useStore();
  const [code, setCode] = useState(progress.code[storageKey] ?? starter);
  const [result, setResult] = useState<PyResult | null>(null);
  const [running, setRunning] = useState(false);
  const [status, setStatus] = useState<PyStatus>(python.status);
  const [stdinText, setStdinText] = useState((stdin ?? []).join('\n'));
  const [showSolution, setShowSolution] = useState(false);

  useEffect(() => python.onStatus(setStatus), []);
  useEffect(() => { python.preload(); }, []);

  // Guarda el código del estudiante (con un pequeño retardo)
  useEffect(() => {
    const t = setTimeout(() => update((p) => (p.code[storageKey] === code ? p : { ...p, code: { ...p.code, [storageKey]: code } })), 600);
    setTutorCtx({ code });
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  const run = async (withTests: boolean) => {
    setRunning(true);
    const inputs = showStdinEditor ? stdinText.split('\n').filter((x, i, a) => !(i === a.length - 1 && x === '')) : stdin ?? [];
    const r = await python.run(code, { stdin: inputs, tests: withTests ? tests : undefined, useDb });
    setResult(r);
    setRunning(false);
    setTutorCtx({ code, lastError: r.error ? `${r.error.tipo}: ${r.error.mensaje}${r.error.linea ? ` (línea ${r.error.linea})` : ''}` : undefined });
    if (withTests) onResult?.({ allPassed: !r.error && !!r.pruebas && r.pruebas.every((t) => t.ok), result: r }, code);
  };

  return (
    <div style={{ display: 'grid', gap: 10 }}>
      <CodeEditor value={code} onChange={setCode} onRun={() => run(!!tests)} />
      {showStdinEditor && (
        <label className="field">Entradas para input() (una por línea)
          <textarea rows={2} value={stdinText} onChange={(e) => setStdinText(e.target.value)} />
        </label>
      )}
      <div className="row">
        <button className="btn" type="button" onClick={() => run(false)} disabled={running}>▶ Ejecutar</button>
        {tests && <button className="btn primary" type="button" onClick={() => run(true)} disabled={running}>✓ Comprobar con pruebas</button>}
        <button className="btn ghost" type="button" onClick={() => { setCode(starter); setResult(null); }}>↺ Reiniciar</button>
        {solution && <button className="btn ghost" type="button" onClick={() => setShowSolution((s) => !s)}>{showSolution ? 'Ocultar' : 'Comparar con'} solución explicada</button>}
        <span className="small faint">{status.text} · Ctrl/Cmd+Enter ejecuta</span>
      </div>
      {!!stdin?.length && !showStdinEditor && <div className="small muted">Entradas simuladas para input(): {stdin.map((s) => `«${s}»`).join(', ')}</div>}
      {result && (
        <div style={{ display: 'grid', gap: 8 }}>
          <div className="console" aria-label="Salida del programa">{result.salida || <span className="faint">(sin salida)</span>}{result.error && <span className="term-err">{(result.salida ? '\n' : '') + (result.error.traza || `${result.error.tipo}: ${result.error.mensaje}`)}</span>}</div>
          {result.error && (
            <div className="notice warn"><strong>Qué significa este error:</strong> {explainPythonError(result.error)}</div>
          )}
          {result.pruebas && (
            <div className="card flat" style={{ padding: 12 }}>
              <div className="small muted" style={{ marginBottom: 4 }}>Pruebas automáticas: {result.pruebas.filter((t) => t.ok).length}/{result.pruebas.length}</div>
              {result.pruebas.map((t, i) => (
                <div className="test-row" key={i}><span>{t.ok ? '✅' : '❌'}</span><span><strong>{t.nombre}</strong>{t.mensaje && <span className="muted"> — {t.mensaje}</span>}</span></div>
              ))}
            </div>
          )}
        </div>
      )}
      {showSolution && solution && (
        <div className="card flat" style={{ padding: 12 }}>
          <div className="small muted">Solución de referencia (compárala con la tuya: hay muchas soluciones válidas)</div>
          <div className="rich"><pre><code>{solution}</code></pre></div>
        </div>
      )}
    </div>
  );
}
