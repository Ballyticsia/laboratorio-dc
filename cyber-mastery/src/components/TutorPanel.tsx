import { useEffect, useRef, useState } from 'react';
import { useStore } from '../store';
import { RichText } from './RichText';
import { askDynamicTutor, buildContext, offlineAnswer, tutorHealth, type ChatMsg } from '../engine/tutor';

export function useTutorHealth() {
  const [h, setH] = useState<{ ai: boolean; model?: string; reason?: string } | null>(null);
  useEffect(() => { tutorHealth().then(setH); }, []);
  return h;
}

export function TutorChat({ embedded = false }: { embedded?: boolean }) {
  const store = useStore();
  const { progress, tutorCtx, tutorPrefill, consumePrefill } = store;
  const health = useTutorHealth();
  const [msgs, setMsgs] = useState<ChatMsg[]>([{ role: 'assistant', source: 'preprogramado', content: 'Hola. Soy tu profesor. Veo la lección, el ejercicio, tu código y tus errores recientes **dentro de la plataforma** (nada fuera de ella). No te daré la respuesta de inmediato: te ayudaré a razonarla con pistas progresivas.' }]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [useAi, setUseAi] = useState(true);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => { listRef.current?.scrollTo({ top: listRef.current.scrollHeight }); }, [msgs]);
  useEffect(() => { if (tutorPrefill) { send(tutorPrefill, tutorPrefill.includes('desde cero') ? 'cero' : tutorPrefill.includes('técnicamente') ? 'tecnico' : 'normal'); consumePrefill(); } /* eslint-disable-next-line */ }, [tutorPrefill]);

  const send = async (text: string, mode: 'normal' | 'cero' | 'tecnico' = 'normal') => {
    if (!text.trim() || busy) return;
    const userMsg: ChatMsg = { role: 'user', content: text };
    const history = [...msgs, userMsg];
    setMsgs(history);
    setInput('');
    const dynamic = health?.ai && useAi;
    if (!dynamic) {
      setMsgs([...history, { role: 'assistant', source: 'preprogramado', content: offlineAnswer(text, tutorCtx, progress, mode) }]);
      return;
    }
    setBusy(true);
    let acc = '';
    setMsgs([...history, { role: 'assistant', source: 'ia', content: '…' }]);
    try {
      await askDynamicTutor(history.filter((m, i) => i > 0), buildContext(tutorCtx, progress), mode, (d) => {
        acc += d;
        setMsgs([...history, { role: 'assistant', source: 'ia', content: acc }]);
      });
    } catch (e) {
      setMsgs([...history, { role: 'assistant', source: 'error', content: `${(e as Error).message}\n\nRespuesta del modo sin IA:\n\n${offlineAnswer(text, tutorCtx, progress, mode)}` }]);
    } finally { setBusy(false); }
  };

  const chips = ['Dame una pista', '¿Por qué mi respuesta está equivocada?', '¿Por qué aparece este error?', '¿Qué conocimientos me faltan?', '¿Qué debería observar en estos registros?'];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: embedded ? 'min(72vh, 760px)' : '100%', minHeight: 0 }}>
      <div className="tutor-head">
        <div className="spread">
          <strong>🎓 Profesor personal</strong>
          {!embedded && <button className="btn small ghost" type="button" onClick={store.closeTutor} aria-label="Cerrar tutor">✕</button>}
        </div>
        <div className="small" style={{ marginTop: 6 }}>
          {health === null ? <span className="faint">Comprobando el tutor dinámico…</span> : health.ai ? (
            <label className="row"><span className="tag ok">Tutor dinámico disponible ({health.model})</span><input type="checkbox" checked={useAi} onChange={(e) => setUseAi(e.target.checked)} /> usar IA</label>
          ) : <span className="tag warn" title={health.reason}>Modo educativo sin IA (explicaciones preprogramadas)</span>}
        </div>
        {tutorCtx.lessonTitle && <div className="small faint" style={{ marginTop: 4 }}>Contexto: {tutorCtx.lessonTitle}{tutorCtx.exercise ? ' · ejercicio activo' : ''}</div>}
      </div>
      <div className="tutor-msgs" ref={listRef}>
        {msgs.map((m, i) => (
          <div key={i} className={`msg ${m.role === 'user' ? 'user' : 'bot'}`}>
            {m.role === 'assistant' && <div className="src">{m.source === 'ia' ? 'Tutor dinámico (IA) — puede equivocarse: contrasta' : m.source === 'error' ? 'Aviso' : 'Explicación preprogramada'}</div>}
            {m.role === 'assistant' ? <RichText text={m.content} /> : m.content}
          </div>
        ))}
      </div>
      <div className="tutor-input">
        <div className="chips">
          <button className="chip" type="button" onClick={() => send('Explícamelo desde cero', 'cero')}>🧒 Explícamelo desde cero</button>
          <button className="chip" type="button" onClick={() => send('Quiero entenderlo técnicamente', 'tecnico')}>🔬 Quiero entenderlo técnicamente</button>
          {chips.map((c) => <button key={c} className="chip" type="button" onClick={() => send(c)}>{c}</button>)}
        </div>
        <form className="row" onSubmit={(e) => { e.preventDefault(); send(input); }} style={{ flexWrap: 'nowrap' }}>
          <input type="text" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Pregunta lo que quieras…" aria-label="Pregunta al tutor" maxLength={2000} />
          <button className="btn primary" type="submit" disabled={busy || !input.trim()}>{busy ? '…' : 'Enviar'}</button>
        </form>
      </div>
    </div>
  );
}

export function TutorPanel() {
  const { tutorOpen, openTutor } = useStore();
  return (
    <>
      {!tutorOpen && <button className="btn primary tutor-fab" type="button" onClick={() => openTutor()}>🎓 Profesor</button>}
      {tutorOpen && <div className="tutor-panel" role="dialog" aria-label="Profesor personal"><TutorChat /></div>}
    </>
  );
}
