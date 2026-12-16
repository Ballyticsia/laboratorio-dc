import { useEffect, useRef, useState } from 'react';
import type { Arrow, Mark } from '../board/Board';
import { answerQuestion, QUICK_QUESTIONS, type CoachMsg } from '../tutor/coach';
import { aiAvailable, askAi, renderMoves, type ChatTurn } from '../tutor/llm';
import { CoachBubble } from './Coach';
import { useProgress } from '../progress/store';
import { weakConcepts } from '../progress/learning';
import { conceptName } from '../curriculum';
import type { Color } from '../chess/util';

interface Props {
  fen: string;
  me: Color;
  history: string[];
  lastFen?: string | null;
  lastSan?: string | null;
  lessonGoal?: string;
  onShow?: (v: { marks?: Mark[]; arrows?: Arrow[] }) => void;
  intro?: string;
}

type Line = { role: 'user'; text: string } | { role: 'coach'; msg: CoachMsg; source: 'ia' | 'offline' };

export default function CoachChat({ fen, me, history, lastFen, lastSan, lessonGoal, onShow, intro }: Props) {
  const p = useProgress();
  const [lines, setLines] = useState<Line[]>(intro ? [{ role: 'coach', msg: { text: intro, tone: 'info' }, source: 'offline' }] : []);
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [ai, setAi] = useState(false);
  const logRef = useRef<HTMLDivElement>(null);

  useEffect(() => { aiAvailable().then(setAi); }, []);
  useEffect(() => { logRef.current?.scrollTo?.({ top: 1e6, behavior: 'smooth' }); }, [lines]);

  const useAi = ai && p.settings.aiTutor;

  async function ask(question: string) {
    if (!question.trim() || busy) return;
    setLines((l) => [...l, { role: 'user', text: question }]);
    setQ('');
    setBusy(true);
    try {
      if (useAi) {
        const chat: ChatTurn[] = lines.slice(-8).map((l) => (l.role === 'user' ? { role: 'user', text: l.text } : { role: 'coach', text: l.msg.text }));
        const weak = weakConcepts(p).slice(0, 4).map((w) => conceptName(w.id));
        const r = await askAi(question, { fen, me, history, lessonGoal, weakConcepts: weak }, chat);
        const text = renderMoves(r.text, p.settings.notation) + (r.removed.length ? '\n\n(Se ocultaron jugadas que no pude verificar con el motor.)' : '');
        setLines((l) => [...l, { role: 'coach', msg: { text, tone: 'info' }, source: 'ia' }]);
        // Las ayudas visuales vienen siempre del análisis verificado, no del modelo.
        const offline = await answerQuestion(question, { fen, me, lastFen, lastSan, notation: p.settings.notation, lessonGoal });
        const vis = offline.find((m) => m.marks?.length || m.arrows?.length);
        if (vis) onShow?.({ marks: vis.marks, arrows: vis.arrows });
      } else {
        const msgs = await answerQuestion(question, { fen, me, lastFen, lastSan, notation: p.settings.notation, lessonGoal });
        setLines((l) => [...l, ...msgs.map((msg) => ({ role: 'coach' as const, msg, source: 'offline' as const }))]);
        const vis = msgs.find((m) => m.marks?.length || m.arrows?.length);
        if (vis) onShow?.({ marks: vis.marks, arrows: vis.arrows });
      }
    } catch (e) {
      const msgs = await answerQuestion(question, { fen, me, lastFen, lastSan, notation: p.settings.notation, lessonGoal });
      setLines((l) => [...l, { role: 'coach', msg: { text: `(El profesor con IA no respondió: ${(e as Error).message}. Te respondo en modo offline.)`, tone: 'warn' }, source: 'offline' }, ...msgs.map((msg) => ({ role: 'coach' as const, msg, source: 'offline' as const }))]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card">
      <div className="row between">
        <h3 style={{ margin: 0 }}>Pregunta al profesor</h3>
        <span className={`chip ${useAi ? 'accent' : ''}`} title={useAi ? 'Respuestas redactadas por Claude a partir de hechos verificados por el motor' : 'Respuestas generadas con reglas pedagógicas y el análisis del motor'}>{useAi ? 'IA + motor' : 'Modo offline'}</span>
      </div>
      <div className="chat-log" ref={logRef} style={{ marginTop: 10 }}>
        {lines.map((l, i) => (l.role === 'user' ? <div key={i} className="user-msg">{l.text}</div> : <CoachBubble key={i} msg={l.msg} />))}
        {busy && <CoachBubble msg={{ text: 'Pensando…', tone: 'info' }} />}
      </div>
      <div className="row" style={{ marginTop: 10, gap: 6 }}>
        {QUICK_QUESTIONS.map((qq) => <button key={qq} className="chip" style={{ cursor: 'pointer' }} onClick={() => (qq.endsWith('…?') ? setQ('¿Qué pasaría si juego ') : ask(qq))}>{qq}</button>)}
      </div>
      <form className="row" style={{ marginTop: 10 }} onSubmit={(e) => { e.preventDefault(); ask(q); }}>
        <input type="text" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Escribe tu pregunta (p. ej. ¿Qué pasaría si juego Cf3?)" style={{ flex: 1 }} aria-label="Pregunta" />
        <button className="btn primary" disabled={busy || !q.trim()}>Preguntar</button>
      </form>
    </div>
  );
}
