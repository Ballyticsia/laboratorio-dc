import { useEffect, useRef, useState } from 'react';
import { Shell } from '../engine/terminal/shell';
import { CHECKS, type CheckResult } from '../engine/terminal/checks';
import { COMMAND_DOCS } from '../engine/terminal/manpages';
import { useStore } from '../store';

interface Line { kind: 'cmd' | 'out' | 'err'; text: string; prompt?: string }

export function TerminalView({ check, onCheck, height = 340, title = 'Terminal simulada', shell: externalShell }: {
  check?: string;
  onCheck?: (r: CheckResult) => void;
  height?: number;
  title?: string;
  shell?: Shell;
}) {
  const { setTutorCtx } = useStore();
  const shellRef = useRef<Shell>(externalShell ?? new Shell());
  const [lines, setLines] = useState<Line[]>([{ kind: 'out', text: 'Terminal SIMULADA de Cyber Mastery. Nada de lo que ejecutes aquí toca tu computador.\nEscribe "help" para ver comandos, "man <comando>" para aprender uno, o "explain <comando>" para descomponerlo.' }]);
  const [input, setInput] = useState('');
  const [histIdx, setHistIdx] = useState<number | null>(null);
  const [status, setStatus] = useState<CheckResult | null>(check ? CHECKS[check](shellRef.current) : null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { bodyRef.current?.scrollTo({ top: bodyRef.current.scrollHeight }); }, [lines]);

  const submit = () => {
    const sh = shellRef.current;
    const prompt = sh.prompt;
    const r = sh.run(input);
    const next: Line[] = [...lines, { kind: 'cmd', text: input, prompt }];
    if (r.out === '\u001bclear') { setLines([]); setInput(''); return; }
    if (r.out) next.push({ kind: 'out', text: r.out.replace(/\n$/, '') });
    if (r.err) next.push({ kind: 'err', text: r.err });
    setLines(next.slice(-400));
    setInput('');
    setHistIdx(null);
    setTutorCtx({ terminalHistory: sh.history.slice(-8).map((h) => `${h.line}  (código ${h.code})`), lastError: r.err || undefined });
    if (check) {
      const res = CHECKS[check](sh);
      setStatus(res);
      onCheck?.(res);
    }
  };

  const onKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const hist = shellRef.current.history;
    if (e.key === 'Enter') { e.preventDefault(); submit(); }
    else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!hist.length) return;
      const idx = histIdx === null ? hist.length - 1 : Math.max(0, histIdx - 1);
      setHistIdx(idx); setInput(hist[idx].line);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (histIdx === null) return;
      const idx = histIdx + 1;
      if (idx >= hist.length) { setHistIdx(null); setInput(''); } else { setHistIdx(idx); setInput(hist[idx].line); }
    } else if (e.key === 'Tab') {
      e.preventDefault();
      // Autocompletado simple: comandos y nombres de la carpeta actual
      const parts = input.split(' ');
      const last = parts[parts.length - 1];
      let candidates: string[];
      if (parts.length === 1) candidates = Object.keys(COMMAND_DOCS).filter((c) => c.startsWith(last));
      else {
        const sh = shellRef.current;
        const dirPart = last.includes('/') ? last.slice(0, last.lastIndexOf('/') + 1) : '';
        const node = sh.fs.get(sh.abs(dirPart || '.'));
        const base = last.slice(dirPart.length);
        candidates = node?.children ? [...node.children.values()].filter((c) => c.name.startsWith(base) && (base.startsWith('.') || !c.name.startsWith('.'))).map((c) => dirPart + c.name + (c.type === 'dir' ? '/' : '')) : [];
      }
      if (candidates.length === 1) { parts[parts.length - 1] = candidates[0]; setInput(parts.join(' ') + (parts.length === 1 ? ' ' : '')); }
      else if (candidates.length > 1) setLines((l) => [...l, { kind: 'cmd', text: input, prompt: shellRef.current.prompt }, { kind: 'out', text: candidates.join('  ') }]);
    } else if (e.key === 'l' && e.ctrlKey) { e.preventDefault(); setLines([]); }
  };

  const reset = () => {
    shellRef.current = new Shell();
    setLines([{ kind: 'out', text: 'Terminal reiniciada: el sistema de archivos simulado volvió a su estado inicial.' }]);
    if (check) { const res = CHECKS[check](shellRef.current); setStatus(res); }
  };

  return (
    <div>
      <div className="term" style={{ height }}>
        <div className="term-head">
          <span>{title} · <span className="term-sim-badge">SIMULADA</span></span>
          <span className="row">
            <button className="btn small ghost" style={{ color: '#8ea0c4', borderColor: '#1b2440' }} onClick={reset} type="button">Reiniciar</button>
          </span>
        </div>
        <div className="term-body" ref={bodyRef} onClick={() => inputRef.current?.focus()} role="log" aria-live="polite">
          {lines.map((l, i) =>
            l.kind === 'cmd' ? (
              <div key={i} className="term-line"><span className="term-prompt">{l.prompt}</span><span>{l.text}</span></div>
            ) : (
              <div key={i} className={l.kind === 'err' ? 'term-err' : ''}>{l.text}</div>
            ),
          )}
          <div className="term-line">
            <span className="term-prompt">{shellRef.current.prompt}</span>
            <input ref={inputRef} className="term-input" value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={onKey} spellCheck={false} autoCapitalize="off" autoCorrect="off" autoComplete="off" aria-label="Escribe un comando" />
          </div>
        </div>
      </div>
      {status && (
        <div className="card flat" style={{ marginTop: 10, padding: 14 }}>
          <div className="small muted" style={{ marginBottom: 6 }}>Validación automática (revisa el estado real del sistema simulado):</div>
          {status.steps.map((s, i) => <div key={i} className="small">{s.done ? '✅' : '⬜'} {s.label}</div>)}
          <div className={`feedback ${status.ok ? 'ok' : ''}`} style={{ marginTop: 8 }}>{status.feedback}</div>
        </div>
      )}
    </div>
  );
}
