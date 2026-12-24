import { AudioLines } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import type { Arrow, Mark } from '../board/Board';
import { answerQuestion, type MoveVerdict } from '../tutor/coach';
import { renderMoves } from '../tutor/llm';
import { speakableText, parseSpokenMove } from '../tutor/speech';
import { getListener, getSample, getSpeaker, type Listener, type Speaker } from '../tutor/voice';
import { askCompanion, cleanName, gameOverLine, greeting, reactToMyMove, reactToOpponent, type CompanionTurn, type Mode, type Persona, type Talk } from '../tutor/companion';
import { update, useProgress } from '../progress/store';
import { weakConcepts } from '../progress/learning';
import { conceptName } from '../curriculum';
import type { Color } from '../chess/util';

export interface Judged { ply: number; san: string; fenBefore: string; verdict: MoveVerdict }

interface Props {
  startFen: string;
  sans: string[];
  me: Color;
  mode: Mode;
  canMove: boolean;
  over: string | null;
  result: string;
  judged: Judged | null;
  onVoiceMove: (san: string) => boolean;
  onShow?: (v: { marks?: Mark[]; arrows?: Arrow[] }) => void;
  /** En el celular: solo el último mensaje; la conversación se despliega con un toque. */
  compact?: boolean;
}

type Line = { who: 'vega' | 'tu'; text: string; note?: string; source?: string };

const QUICK = ['¿Qué amenaza mi rival?', '¿Qué debería mirar ahora?', '¿Cuál es mi plan?', '¿Cómo voy?'];

export default function Companion({ startFen, sans, me, mode, canMove, over, result, judged, onVoiceMove, onShow, compact = false }: Props) {
  const p = useProgress();
  const s = p.settings;
  const [lines, setLines] = useState<Line[]>([]);
  const [speaking, setSpeaking] = useState(false);
  const [listening, setListening] = useState(false);
  const [partial, setPartial] = useState('');
  const [busy, setBusy] = useState(false);
  const [input, setInput] = useState('');
  const [hasMic, setHasMic] = useState<boolean | null>(null);
  const [hasVoice, setHasVoice] = useState<boolean | null>(null);
  const [aiKind, setAiKind] = useState<'claude' | 'otra' | null>(null);
  const [open, setOpen] = useState(false);
  const speaker = useRef<Speaker | null>(null);
  const listener = useRef<Listener | null>(null);
  const queue = useRef<string[]>([]);
  const draining = useRef(false);
  const heard = useRef('');
  const silence = useRef<ReturnType<typeof setTimeout>>();
  const logRef = useRef<HTMLDivElement>(null);
  const settingsRef = useRef(s);
  settingsRef.current = s;
  const persona = (): Persona => ({ name: cleanName(settingsRef.current.vegaName), style: settingsRef.current.vegaStyle });
  const stateRef = useRef({ sans, canMove });
  stateRef.current = { sans, canMove };

  const fenNow = useCallback(() => { const c = new Chess(startFen); for (const m of stateRef.current.sans) c.move(m); return c; }, [startFen]);

  // ---- voz
  const drain = useCallback(async () => {
    if (draining.current) return;
    draining.current = true;
    while (queue.current.length && speaker.current && settingsRef.current.voiceOn) {
      const text = queue.current.shift()!;
      try { await speaker.current.speak(text); } catch { queue.current = []; }
    }
    queue.current = [];
    draining.current = false;
  }, []);

  const say = useCallback((text: string, opts: { note?: string; source?: string; speak?: boolean } = {}) => {
    setLines((l) => [...l.slice(-40), { who: 'vega', text, note: opts.note, source: opts.source }]);
    if (opts.speak === false || !settingsRef.current.voiceOn || !speaker.current) return;
    queue.current.push(speakableText(text));
    if (queue.current.length > 2) queue.current.splice(0, queue.current.length - 2); // nunca acumula más de dos frases
    drain();
  }, [drain]);

  function hush() { queue.current = []; speaker.current?.stop(); }

  // ---- arranque: voz, micrófono y saludo
  useEffect(() => {
    let alive = true;
    getSpeaker(() => settingsRef.current.voiceName, () => settingsRef.current.voiceRate).then((sp) => {
      if (!alive) return;
      speaker.current = sp;
      setHasVoice(!!sp);
      sp?.onState((st) => setSpeaking(st === 'speaking'));
      say(greeting(settingsRef.current.name, me, mode, undefined, persona()));
    });
    getListener().then((li) => {
      if (!alive) return;
      listener.current = li;
      setHasMic(!!li);
      if (!li) return;
      li.onPartial((t) => { setPartial(t); armSilence(); });
      li.onFinal((t) => { heard.current = (heard.current + ' ' + t).trim(); setPartial(''); armSilence(); });
      li.onState((st) => {
        setListening(st === 'listening');
        if (st === 'idle') { clearTimeout(silence.current); const t = heard.current; heard.current = ''; setPartial(''); if (t) handleRef.current(t); }
      });
    });
    getSample().then((smp) => alive && setAiKind(smp ? 'claude' : 'otra'));
    return () => { alive = false; hush(); clearTimeout(silence.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function armSilence() {
    clearTimeout(silence.current);
    silence.current = setTimeout(() => { listener.current?.stop().catch(() => {}); }, 1400);
  }

  useEffect(() => { logRef.current?.scrollTo?.({ top: 1e6, behavior: 'smooth' }); }, [lines, partial]);

  // ---- reacciones a las jugadas
  const seenPly = useRef(sans.length);
  useEffect(() => {
    const n = sans.length;
    if (n <= seenPly.current) { seenPly.current = n; return; } // deshacer o sin cambios
    seenPly.current = n;
    const c = new Chess(startFen);
    for (const m of sans.slice(0, -1)) c.move(m);
    const fenBefore = c.fen();
    const mover = c.turn();
    const san = sans[n - 1];
    c.move(san);
    if (mover !== me) {
      const line = reactToOpponent(fenBefore, san, c.fen(), me, s.talk as Talk, mode);
      if (line) say(line);
    } else if (mode === 'independiente' && s.talk === 'mucho') {
      say(`[[${san}]]. Anotado.`);
    }
  }, [sans, startFen, me, mode, s.talk, say]);

  const seenJudged = useRef<Judged | null>(null);
  useEffect(() => {
    if (!judged || judged === seenJudged.current) return;
    seenJudged.current = judged;
    const line = reactToMyMove(judged.verdict, judged.san, judged.fenBefore, s.talk as Talk, mode, undefined, persona());
    if (line) say(line);
  }, [judged, mode, s.talk, say]);

  const saidOver = useRef(false);
  useEffect(() => {
    if (!over || saidOver.current) return;
    saidOver.current = true;
    const won = (result === '1-0' && me === 'w') || (result === '0-1' && me === 'b');
    say(gameOverLine(won, result === '1/2-1/2', over, persona()));
  }, [over, result, me, say]);

  // ---- lo que dice el alumno
  const handleRef = useRef<(t: string) => void>(() => {});
  handleRef.current = (t) => { handle(t); };
  async function handle(raw: string) {
    const text = raw.trim();
    if (!text) return;
    setLines((l) => [...l.slice(-40), { who: 'tu', text }]);
    const low = text.toLowerCase();
    if (/^(silencio|c[aá]llate|basta|para|stop)\b/.test(low)) { hush(); return; }
    if (/^(repite|repítelo|otra vez)\b/.test(low)) { const last = [...lines].reverse().find((l) => l.who === 'vega'); if (last) say(last.text); return; }
    if (/\b(habla menos|menos comentarios)\b/.test(low)) { update((d) => { d.settings.talk = 'poco'; }); say('De acuerdo, hablaré solo cuando sea importante.'); return; }
    if (/\b(habla m[aá]s|comenta m[aá]s|m[aá]s comentarios)\b/.test(low)) { update((d) => { d.settings.talk = 'mucho'; }); say('Perfecto, comentaré cada jugada.'); return; }
    const c = fenNow();
    const mv = parseSpokenMove(c.fen(), text);
    if (mv.kind !== 'none') {
      if (!stateRef.current.canMove) { say(over ? 'La partida ya terminó.' : 'Espera tu turno: ahora mueve el rival.'); return; }
      if (mv.kind === 'move') {
        if (!onVoiceMove(mv.san)) say('No pude hacer esa jugada ahora.');
        return;
      }
      if (mv.kind === 'ambiguous') { say(`Hay varias: ${mv.options.slice(0, 3).map((o) => `[[${o}]]`).join(', ')}. ¿Cuál quieres?`); return; }
      say(mv.reason);
      return;
    }
    await ask(text);
  }

  async function ask(question: string) {
    setBusy(true);
    try {
      const c = fenNow();
      const hist = c.history();
      const verbose = c.history({ verbose: true });
      const last = verbose[verbose.length - 1];
      const chat: CompanionTurn[] = lines.slice(-6).map((l) => ({ who: l.who, text: l.text }));
      const weak = weakConcepts(p).slice(0, 4).map((w) => conceptName(w.id));
      const r = await askCompanion(question, { fen: c.fen(), me, history: hist, weakConcepts: weak, mode, notation: s.notation, lastFen: last?.before ?? null, lastSan: last?.san ?? null }, chat, s.aiTutor, persona());
      say(r.text, { note: r.note, source: r.source });
      // las ayudas visuales vienen del análisis verificado, no del modelo
      if (onShow && mode !== 'independiente') {
        const msgs = await answerQuestion(question, { fen: c.fen(), me, lastFen: last?.before ?? null, lastSan: last?.san ?? null, notation: s.notation });
        const vis = msgs.find((m) => m.marks?.length || m.arrows?.length);
        if (vis) onShow({ marks: vis.marks, arrows: vis.arrows });
      }
    } finally { setBusy(false); }
  }

  // ---- micrófono: start() debe llamarse directamente desde el clic o la tecla
  function toggleMic() {
    const li = listener.current;
    if (!li) return;
    if (listening) { li.stop().catch(() => {}); return; }
    hush();
    heard.current = '';
    li.start().catch((e: { code?: string }) => {
      setListening(false);
      if (e?.code === 'not_granted') { setHasMic(false); say('No tengo permiso para usar el micrófono. Puedes escribirme abajo.', { speak: false }); }
    });
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement)?.tagName;
      if (e.code !== 'Space' || e.repeat || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'BUTTON' || tag === 'SELECT') return;
      e.preventDefault();
      toggleMic();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const n = s.notation;
  const state = listening ? 'listening' : speaking ? 'speaking' : busy ? 'thinking' : 'idle';
  const status = listening ? 'Te escucho…' : speaking ? 'Hablando' : busy ? 'Pensando…' : 'Atenta';

  const name = cleanName(s.vegaName);
  const lastVega = [...lines].reverse().find((l) => l.who === 'vega');
  const showLog = !compact || open;
  const talkToggle = (
    <div className="toggle sm" role="group" aria-label={`Cuánto habla ${name}`}>
      {(['poco', 'normal', 'mucho'] as Talk[]).map((t) => <button key={t} className={s.talk === t ? 'on' : ''} onClick={() => update((d) => { d.settings.talk = t; })}>{t}</button>)}
    </div>
  );

  return (
    <div className={`card vega ${compact ? 'compact' : ''}`}>
      <div className="vega-head">
        <div className={`vega-av ${state}`} aria-hidden>{name.slice(0, 1).toUpperCase()}<i /><span className="wave"><AudioLines size={11} strokeWidth={2.4} color="var(--accent-ink)" /></span></div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <strong>{name}</strong>
          <div className="faint small" aria-live="polite">{status}{aiKind === 'claude' && s.aiTutor ? ' · con Claude' : ''}</div>
        </div>
        <div className="row" style={{ gap: 6, flexWrap: 'nowrap' }}>
          {hasVoice !== false && (
            <button className="btn sm" aria-pressed={s.voiceOn} title={s.voiceOn ? `Silenciar a ${name}` : 'Activar la voz'} onClick={() => { if (s.voiceOn) hush(); update((d) => { d.settings.voiceOn = !d.settings.voiceOn; }); }}>
              <SpeakerIcon on={s.voiceOn} /><span className="sr-only">{s.voiceOn ? 'Silenciar' : 'Activar voz'}</span>
            </button>
          )}
          {compact
            ? <button className="btn sm" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Ocultar' : `Conversación${lines.length > 1 ? ` (${lines.length})` : ''}`}</button>
            : talkToggle}
        </div>
      </div>
      {showLog ? (
        <div className="chat-log vega-log" ref={logRef}>
          {lines.map((l, i) => (
            <div key={i} className={l.who === 'tu' ? 'user-msg' : 'vega-msg'}>
              {renderMoves(l.text, n)}
              {l.note && <div className="faint small">{l.note}</div>}
            </div>
          ))}
          {partial && <div className="user-msg faint">{partial}…</div>}
        </div>
      ) : (
        <div className="vega-last" aria-live="polite">
          {partial ? <div className="user-msg faint">{partial}…</div> : lastVega && <div className="vega-msg" key={lines.length}>{renderMoves(lastVega.text, n)}{lastVega.note && <div className="faint small">{lastVega.note}</div>}</div>}
        </div>
      )}
      {compact && open && <div className="row" style={{ marginTop: 8 }}><span className="faint small">Cuánto habla:</span>{talkToggle}</div>}
      {mode !== 'independiente' && (
        <div className="vega-quick">
          {QUICK.map((q) => <button key={q} className="chip" disabled={busy} onClick={() => handle(q)}>{q}</button>)}
        </div>
      )}
      <form className="row" style={{ marginTop: 8, gap: 6, flexWrap: 'nowrap' }} onSubmit={(e) => { e.preventDefault(); const t = input; setInput(''); handle(t); }}>
        {hasMic && (
          <button type="button" className={`btn mic ${listening ? 'on' : ''}`} onClick={toggleMic} aria-pressed={listening} title={`Hablar con ${name} (también con la barra espaciadora)`}>
            <MicIcon on={listening} /><span className="sr-only">{listening ? 'Dejar de escuchar' : 'Hablar'}</span>
          </button>
        )}
        <input type="text" value={input} onChange={(e) => setInput(e.target.value)} placeholder={compact ? 'Pregunta o dicta: «caballo a f3»' : mode === 'independiente' ? 'Dicta o escribe tu jugada: «caballo a f3»' : 'Pregunta o dicta una jugada: «caballo a f3»'} style={{ flex: 1, minWidth: 0 }} aria-label={`Mensaje para ${name}`} enterKeyHint="send" />
        <button className="btn primary" disabled={busy || !input.trim()}>Enviar</button>
      </form>
      {(!compact || open) && (
        <p className="faint small" style={{ marginTop: 6 }}>
          {hasMic ? 'Pulsa el micrófono o la barra espaciadora y habla. ' : hasMic === false ? 'El micrófono no está disponible aquí: escríbeme. ' : ''}
          Puedes decir «juega e4», «caballo a f3», «enroque corto», «silencio» o «repite».
        </p>
      )}
    </div>
  );
}

function MicIcon({ on }: { on: boolean }) {
  return on
    ? <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" /></svg>
    : <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>;
}

function SpeakerIcon({ on }: { on: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M4 9v6h4l5 4V5L8 9H4z" />
      {on ? <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" /> : <path d="M17 9l5 6M22 9l-5 6" />}
    </svg>
  );
}
