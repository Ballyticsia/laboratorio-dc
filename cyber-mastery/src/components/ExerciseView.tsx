import { useMemo, useState } from 'react';
import type { Exercise } from '../types';
import { useStore } from '../store';
import { RichText } from './RichText';
import { CodeRunner } from './CodeRunner';
import { TerminalView } from './TerminalView';

export function normalizeAnswer(s: string): string {
  return s
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/\s*([=,;()])\s*/g, '$1')
    .replace(/;$/, '')
    .replace(/["“”]/g, '"');
}

function shuffle<T>(arr: T[], seed: string): T[] {
  // Barajado determinista (por id) para que el orden no cambie al volver a renderizar.
  const a = [...arr];
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  for (let i = a.length - 1; i > 0; i--) {
    h = (h * 1103515245 + 12345) >>> 0;
    const j = h % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  if (a.every((x, i) => x === arr[i]) && a.length > 1) [a[0], a[1]] = [a[1], a[0]];
  return a;
}

export function ExerciseView({ exercise, onSolved, compact = false, forceRetry = false }: { exercise: Exercise; onSolved?: () => void; compact?: boolean; forceRetry?: boolean }) {
  const { progress, recordAttempt, setTutorCtx, openTutor } = useStore();
  const solvedBefore = !!progress.solved[exercise.id];
  const [hintsShown, setHintsShown] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [done, setDone] = useState(false);
  const [retry, setRetry] = useState(forceRetry);

  // estado por tipo
  const [choice, setChoice] = useState<number | null>(null);
  const [text, setText] = useState('');
  const initialOrder = useMemo(() => (exercise.type === 'order' ? shuffle(exercise.items, exercise.id) : []), [exercise]);
  const [order, setOrder] = useState<string[]>(initialOrder);

  const focusTutor = () => setTutorCtx({ exercise: { id: exercise.id, prompt: exercise.prompt, type: exercise.type, hints: exercise.hints, hintsShown } });

  const finish = (ok: boolean, given: string, diagnosis: string) => {
    if (done) return;
    recordAttempt(exercise, ok, given, diagnosis, revealed ? exercise.hints.length + 1 : hintsShown);
    setAttempts((a) => a + 1);
    if (ok) { setDone(true); onSolved?.(); }
    focusTutor();
  };

  const check = () => {
    if (exercise.type === 'mcq') {
      if (choice === null) return;
      const ok = choice === exercise.answer;
      const why = exercise.why?.[choice] ?? null;
      setFeedback(ok ? { ok, text: exercise.explanation } : { ok, text: why ?? 'Esa no es la respuesta. Relee la pregunta y descarta opciones una a una.' });
      finish(ok, exercise.options[choice], ok ? '' : why ?? 'opción incorrecta');
    } else if (exercise.type === 'text') {
      if (!text.trim()) return;
      const n = normalizeAnswer(text);
      const ok = exercise.accept.some((a) => normalizeAnswer(a) === n);
      const mistake = exercise.mistakes?.find((m) => normalizeAnswer(m.match) === n);
      const diag = mistake?.diagnosis ?? 'La respuesta no coincide con lo esperado. Revisa la ortografía, los espacios y las mayúsculas si es un comando; o pide una pista.';
      setFeedback(ok ? { ok, text: exercise.explanation } : { ok, text: diag });
      finish(ok, text, ok ? '' : diag);
    } else if (exercise.type === 'order') {
      const ok = order.every((x, i) => x === exercise.items[i]);
      const firstWrong = order.findIndex((x, i) => x !== exercise.items[i]);
      const diag = `El paso ${firstWrong + 1} no va ahí. Pregúntate: ¿qué tiene que ocurrir antes para que este paso sea posible?`;
      setFeedback(ok ? { ok, text: exercise.explanation } : { ok, text: diag });
      finish(ok, order.join(' → '), ok ? '' : diag);
    }
  };

  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= order.length) return;
    const a = [...order];
    [a[i], a[j]] = [a[j], a[i]];
    setOrder(a);
  };

  const showHint = () => { setHintsShown((h) => Math.min(exercise.hints.length, h + 1)); setTimeout(focusTutor, 0); };

  if (solvedBefore && !retry && !done) {
    return (
      <div className="exercise">
        <div className="spread"><div className="prompt" style={{ margin: 0 }}>{exercise.prompt}</div><span className="tag ok">Resuelto ✓</span></div>
        {!compact && <div className="small muted" style={{ marginTop: 6 }}><RichText text={exercise.explanation} /></div>}
        <button className="btn small ghost" type="button" onClick={() => setRetry(true)}>Practicar de nuevo</button>
      </div>
    );
  }

  const typeLabel: Record<Exercise['type'], string> = { mcq: 'Selección', text: 'Respuesta escrita', order: 'Ordenar', code: 'Programación (Python real)', terminal: 'Terminal (simulada)' };

  return (
    <div className="exercise" onFocus={focusTutor}>
      <div className="spread" style={{ marginBottom: 6 }}>
        <span className="tag info">{typeLabel[exercise.type]}</span>
        {done && <span className="tag ok">Correcto ✓</span>}
      </div>
      <div className="prompt">{exercise.prompt}</div>

      {exercise.type === 'mcq' && (
        <div role="radiogroup">
          {exercise.options.map((o, i) => {
            const cls = feedback && choice === i ? (feedback.ok ? 'right' : 'wrong') : choice === i ? 'sel' : '';
            return (
              <button key={i} type="button" role="radio" aria-checked={choice === i} className={`opt ${cls}`} disabled={done} onClick={() => { setChoice(i); setFeedback(null); }}>
                <span className="mono faint">{String.fromCharCode(65 + i)}</span><span style={{ whiteSpace: 'pre-wrap' }}>{o}</span>
              </button>
            );
          })}
        </div>
      )}

      {exercise.type === 'text' && (
        <input type="text" value={text} disabled={done} placeholder={exercise.placeholder ?? 'Escribe tu respuesta'} onChange={(e) => { setText(e.target.value); setFeedback(null); }} onKeyDown={(e) => e.key === 'Enter' && check()} className="mono" aria-label="Tu respuesta" spellCheck={false} autoCapitalize="off" />
      )}

      {exercise.type === 'order' && (
        <div>
          {order.map((it, i) => (
            <div className="order-item" key={it}>
              <span className="num">{i + 1}</span>
              <span style={{ flex: 1 }}>{it}</span>
              <button className="btn small ghost" type="button" disabled={done || i === 0} onClick={() => move(i, -1)} aria-label="Subir">↑</button>
              <button className="btn small ghost" type="button" disabled={done || i === order.length - 1} onClick={() => move(i, 1)} aria-label="Bajar">↓</button>
            </div>
          ))}
        </div>
      )}

      {exercise.type === 'code' && (
        <CodeRunner
          storageKey={exercise.id}
          starter={exercise.starter}
          tests={exercise.tests}
          stdin={exercise.stdin}
          useDb={exercise.skill === 'sqli'}
          solution={revealed || attempts >= 2 ? exercise.solution : undefined}
          onResult={(o, code) => {
            if (done) return;
            const failing = o.result.error ? `${o.result.error.tipo}: ${o.result.error.mensaje}` : (o.result.pruebas ?? []).filter((t) => !t.ok).map((t) => t.nombre).join('; ');
            setFeedback(o.allPassed ? { ok: true, text: exercise.explanation } : { ok: false, text: 'Aún no pasan todas las pruebas. Lee cuál falla y por qué; ejecuta tu programa con ▶ para ver su salida.' });
            finish(o.allPassed, code, o.allPassed ? '' : `Pruebas fallidas: ${failing}`);
          }}
        />
      )}

      {exercise.type === 'terminal' && (
        <TerminalView check={exercise.check} height={300} onCheck={(r) => { if (r.ok && !done) { setFeedback({ ok: true, text: exercise.explanation }); finish(true, 'terminal', ''); } }} />
      )}

      {(exercise.type === 'mcq' || exercise.type === 'text' || exercise.type === 'order') && !done && (
        <div className="row" style={{ marginTop: 10 }}>
          <button className="btn primary" type="button" onClick={check} disabled={exercise.type === 'mcq' ? choice === null : exercise.type === 'text' ? !text.trim() : false}>Comprobar</button>
        </div>
      )}

      <div className="row" style={{ marginTop: 10 }}>
        {hintsShown < exercise.hints.length && !done && <button className="btn small" type="button" onClick={showHint}>💡 Pista {hintsShown + 1} de {exercise.hints.length}</button>}
        {!done && attempts >= 2 && !revealed && <button className="btn small ghost" type="button" onClick={() => setRevealed(true)}>Ver la explicación completa</button>}
        <button className="btn small ghost" type="button" onClick={() => { focusTutor(); openTutor(feedback && !feedback.ok ? '¿Por qué mi respuesta está equivocada?' : 'No entiendo este ejercicio, ¿me ayudas sin darme la respuesta?'); }}>🎓 Preguntar al tutor</button>
      </div>
      {exercise.hints.slice(0, hintsShown).map((h, i) => <div className="hint" key={i}><strong>Pista {i + 1}:</strong> {h}</div>)}
      {feedback && <div className={`feedback ${feedback.ok ? 'ok' : 'bad'}`}>{feedback.ok ? <strong>¡Correcto! </strong> : <strong>Todavía no. </strong>}<RichText text={feedback.text} /></div>}
      {revealed && !done && <div className="feedback"><strong>Corrección detallada:</strong> <RichText text={exercise.explanation} /><div className="small muted">Ahora inténtalo tú: el ejercicio seguirá pendiente hasta que lo resuelvas. Volverá en tu repaso espaciado.</div></div>}
    </div>
  );
}
