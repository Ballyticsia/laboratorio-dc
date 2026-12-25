import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw, SkipBack, SkipForward } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { moveFeedback } from '../ui/feedback';
import { getSpeaker, type Speaker } from '../tutor/voice';
import { getProgress } from '../progress/store';

/**
 * Reproductor de una partida: reproducir/pausa, jugada a jugada, inicio y final, tres velocidades,
 * pausa automática en los momentos clave y narración opcional con la voz de la app.
 * Suena cada jugada que avanza (con el ajuste «Sonido»). Si quien mira navega por su cuenta
 * (lista de jugadas, gráfica, flechas), la reproducción se detiene.
 * Teclado: espacio reproduce o pausa; ← y → cambian de jugada.
 */
export type Speed = 'lento' | 'normal' | 'rapido';
export const DELAY: Record<Speed, number> = { lento: 2800, normal: 1600, rapido: 700 };
const SPEED_NAME: Record<Speed, string> = { lento: 'Lento', normal: 'Normal', rapido: 'Rápido' };

interface Prefs { speed: Speed; stopAtKey: boolean; narrate: boolean }
const PREFS_KEY = 'cm-playback';
function loadPrefs(): Prefs {
  const d: Prefs = { speed: 'normal', stopAtKey: true, narrate: false };
  try { return { ...d, ...JSON.parse(localStorage.getItem(PREFS_KEY) ?? '{}') }; } catch { return d; }
}
function savePrefs(p: Prefs) { try { localStorage.setItem(PREFS_KEY, JSON.stringify(p)); } catch { /* sin almacenamiento */ } }

export interface PlaybackProps {
  /** Jugadas aplicadas en la posición que se ve (0 = inicio). */
  view: number;
  /** Número total de jugadas. */
  max: number;
  onGo: (v: number) => void;
  /** SAN de la jugada que lleva a la posición i (i ≥ 1), para el sonido. */
  sanAt: (i: number) => string;
  /** Si la jugada que lleva a i es un momento clave, por qué (se pausa ahí); si no, null. */
  keyMoment?: (i: number) => string | null;
  /** Qué decir en voz alta al llegar a i; `stopped` es true si la reproducción se detuvo ahí. */
  narration?: (i: number, stopped: boolean) => string;
  /** Nombre corto de los momentos clave en el interruptor. */
  keyLabel?: string;
}

const isTyping = (t: EventTarget | null) => t instanceof HTMLElement && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable || t.getAttribute('role') === 'slider');

export default function Playback({ view, max, onGo, sanAt, keyMoment, narration, keyLabel = 'Parar en momentos clave' }: PlaybackProps) {
  const [prefs, setPrefsState] = useState<Prefs>(loadPrefs);
  const [playing, setPlaying] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [stopNote, setStopNote] = useState<string | null>(null);
  const [voice, setVoice] = useState<Speaker | null>(null);
  const selfSet = useRef<number | null>(null); // la última jugada a la que avanzó el propio reproductor
  const prev = useRef(view);
  const live = useRef({ view, max, playing, prefs, voice, sanAt, keyMoment, narration, onGo });
  live.current = { view, max, playing, prefs, voice, sanAt, keyMoment, narration, onGo };

  const setPrefs = (p: Partial<Prefs>) => setPrefsState((o) => { const n = { ...o, ...p }; savePrefs(n); return n; });

  // voz de la app (la de claude.ai o la del navegador), solo si hay narración posible
  useEffect(() => {
    let alive = true;
    if (!narration) return;
    getSpeaker(() => getProgress().settings.voiceName, () => getProgress().settings.voiceRate).then((sp) => { if (alive) setVoice(sp); });
    return () => { alive = false; };
  }, [narration]);
  useEffect(() => () => { live.current.voice?.stop(); }, []);

  function say(text: string) {
    const sp = live.current.voice;
    if (!sp || !text) return;
    setSpeaking(true);
    sp.speak(text).catch(() => undefined).finally(() => setSpeaking(false));
  }
  function hush() { live.current.voice?.stop(); setSpeaking(false); }

  // cada cambio de jugada: sonido si avanza una; detenerse si el cambio no lo hizo el reproductor
  useEffect(() => {
    const before = prev.current;
    prev.current = view;
    if (view === before) return;
    if (view === before + 1 && view >= 1) moveFeedback(sanAt(view), false);
    if (selfSet.current !== view) {
      if (live.current.playing) { setPlaying(false); hush(); }
      setStopNote(null);
    }
    selfSet.current = null;
  }, [view]); // eslint-disable-line react-hooks/exhaustive-deps

  // el paso automático
  useEffect(() => {
    if (!playing || speaking) return;
    if (view >= max) { setPlaying(false); return; }
    const t = setTimeout(() => {
      const L = live.current;
      const next = L.view + 1;
      selfSet.current = next;
      L.onGo(next);
      const why = L.prefs.stopAtKey ? L.keyMoment?.(next) ?? null : null;
      if (why) { setPlaying(false); setStopNote(why); }
      else setStopNote(null);
      if (next >= L.max) setPlaying(false);
      if (L.prefs.narrate && L.narration) say(L.narration(next, !!why));
    }, prefs.narrate && voice ? 450 : DELAY[prefs.speed]);
    return () => clearTimeout(t);
  }, [playing, speaking, view, max, prefs.speed, prefs.narrate, voice]); // eslint-disable-line react-hooks/exhaustive-deps

  function toggle() {
    if (live.current.playing) { setPlaying(false); hush(); return; }
    hush();
    setStopNote(null);
    if (live.current.view >= live.current.max) { selfSet.current = 0; live.current.onGo(0); }
    setPlaying(true);
  }
  function step(v: number) { setPlaying(false); hush(); setStopNote(null); onGo(Math.max(0, Math.min(max, v))); }

  // teclado: espacio y flechas cuando no hay nada enfocado (la lista de jugadas y la gráfica tienen sus propias flechas)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || isTyping(e.target)) return;
      const free = e.target === document.body || e.target === document.documentElement || e.target === null;
      if (!free) return;
      if (e.code === 'Space') { e.preventDefault(); toggle(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); step(live.current.view + 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); step(live.current.view - 1); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }); // se vuelve a registrar en cada render para usar el estado actual

  const done = max > 0 ? (view / max) * 100 : 0;
  const atEnd = view >= max;
  return (
    <div className={`pb${playing ? ' on' : ''}`} role="group" aria-label="Reproducir la partida">
      <div className="pb-row">
        <div className="pb-ctrl">
          <button className="btn sm icon" onClick={() => step(0)} disabled={view === 0} aria-label="Al inicio" title="Al inicio"><SkipBack size={17} /></button>
          <button className="btn sm icon" onClick={() => step(view - 1)} disabled={view === 0} aria-label="Jugada anterior" title="Jugada anterior (←)"><ChevronLeft size={19} /></button>
          <button className="btn primary pb-play" onClick={toggle} aria-pressed={playing} title="Reproducir o pausar (espacio)">
            {playing ? <Pause size={18} fill="currentColor" /> : atEnd ? <RotateCcw size={18} /> : <Play size={18} fill="currentColor" />}
            <span>{playing ? 'Pausa' : atEnd ? 'Ver otra vez' : view === 0 ? 'Reproducir' : 'Seguir'}</span>
          </button>
          <button className="btn sm icon" onClick={() => step(view + 1)} disabled={atEnd} aria-label="Jugada siguiente" title="Jugada siguiente (→)"><ChevronRight size={19} /></button>
          <button className="btn sm icon" onClick={() => step(max)} disabled={atEnd} aria-label="Al final" title="Al final"><SkipForward size={17} /></button>
        </div>
        <span className="pb-count" aria-live="off">{view === 0 ? 'Inicio' : `Jugada ${Math.ceil(view / 2)}`} <span className="faint">de {Math.ceil(max / 2)}</span></span>
      </div>
      <div className="pb-prog" aria-hidden><span style={{ width: `${done}%` }} /></div>
      <div className="pb-opts">
        <div className="pb-seg" role="radiogroup" aria-label="Velocidad">
          {(Object.keys(DELAY) as Speed[]).map((s) => (
            <button key={s} role="radio" aria-checked={prefs.speed === s} className={prefs.speed === s ? 'sel' : ''} onClick={() => setPrefs({ speed: s })}>{SPEED_NAME[s]}</button>
          ))}
        </div>
        {narration && voice && (
          <label className="pb-check"><input type="checkbox" checked={prefs.narrate} onChange={(e) => { setPrefs({ narrate: e.target.checked }); if (!e.target.checked) hush(); }} />Narrar</label>
        )}
        {keyMoment && (
          <label className="pb-check"><input type="checkbox" checked={prefs.stopAtKey} onChange={(e) => setPrefs({ stopAtKey: e.target.checked })} />{keyLabel}</label>
        )}
      </div>
      {stopNote && (
        <p className="pb-note" role="status">
          <Pause size={15} aria-hidden /> <span><b>Momento clave:</b> {stopNote}. Lee la explicación y pulsa «Seguir» cuando quieras.</span>
        </p>
      )}
    </div>
  );
}
