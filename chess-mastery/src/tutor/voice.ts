/**
 * Voz y conversación del asistente.
 *
 * Dentro de claude.ai la página puede usar capacidades de la plataforma:
 *   - `sample`: preguntar a Claude (sin clave en la app; usa la cuenta de quien la abre),
 *   - `tts`: hablar con una voz de Claude,
 *   - `dictation`: convertir tu voz en texto.
 * Fuera de claude.ai se usan, si existen, la síntesis y el reconocimiento de voz del navegador.
 * Si nada está disponible, el asistente sigue funcionando por escrito.
 */

/* eslint-disable @typescript-eslint/no-explicit-any */
declare global {
  interface Window { claude?: { use(name: string): Promise<any> } }
}

type Cap = any;
const capCache = new Map<string, Promise<Cap | null>>();

/** Resuelve una capacidad de la plataforma, o null (también si tarda más de `wait` ms). */
export function capability(name: string, wait = 8000): Promise<Cap | null> {
  if (!capCache.has(name)) {
    const use = typeof window !== 'undefined' ? window.claude?.use : undefined;
    const p: Promise<Cap | null> = use
      ? Promise.race([Promise.resolve(use.call(window.claude, name)).catch(() => null), new Promise<null>((r) => setTimeout(() => r(null), wait))])
      : Promise.resolve(null);
    capCache.set(name, p);
  }
  return capCache.get(name)!;
}

// ---------------------------------------------------------------------------
// Hablar

export type SpeakState = 'idle' | 'speaking';
export interface Speaker {
  kind: 'claude' | 'browser';
  speak(text: string): Promise<void>;
  stop(): void;
  onState(fn: (s: SpeakState) => void): void;
}

export type VoiceName = '' | 'buttery' | 'airy' | 'glassy' | 'rounded';

function claudeSpeaker(t: Cap, voice: () => VoiceName, rate: () => number): Speaker {
  const listeners = new Set<(s: SpeakState) => void>();
  try { t.onState(({ state }: { state: string }) => listeners.forEach((l) => l(state === 'speaking' ? 'speaking' : 'idle'))); } catch { /* sin eventos */ }
  return {
    kind: 'claude',
    async speak(text) {
      const v = voice();
      await t.speak(text.slice(0, 1900), { ...(v ? { voice: v } : {}), rate: rate(), language: 'es' });
    },
    stop() { try { t.stop(); } catch { /* nada que parar */ } },
    onState(fn) { listeners.add(fn); },
  };
}

function browserSpeaker(rate: () => number): Speaker | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') return null;
  const listeners = new Set<(s: SpeakState) => void>();
  const synth = window.speechSynthesis;
  return {
    kind: 'browser',
    speak(text) {
      return new Promise<void>((resolve) => {
        const u = new SpeechSynthesisUtterance(text);
        u.lang = 'es-ES';
        u.rate = rate();
        const es = synth.getVoices().find((v) => v.lang.startsWith('es'));
        if (es) u.voice = es;
        u.onstart = () => listeners.forEach((l) => l('speaking'));
        u.onend = u.onerror = () => { listeners.forEach((l) => l('idle')); resolve(); };
        synth.speak(u);
      });
    },
    stop() { synth.cancel(); listeners.forEach((l) => l('idle')); },
    onState(fn) { listeners.add(fn); },
  };
}

let speakerP: Promise<Speaker | null> | null = null;
export function getSpeaker(voice: () => VoiceName, rate: () => number): Promise<Speaker | null> {
  speakerP ??= capability('tts').then((t) => (t ? claudeSpeaker(t, voice, rate) : browserSpeaker(rate)));
  return speakerP;
}

// ---------------------------------------------------------------------------
// Escuchar

export type ListenState = 'idle' | 'listening';
export interface Listener {
  kind: 'claude' | 'browser';
  start(): Promise<void>;
  stop(): Promise<void>;
  onPartial(fn: (text: string) => void): void;
  onFinal(fn: (text: string) => void): void;
  onState(fn: (s: ListenState, reason?: string) => void): void;
}

function claudeListener(d: Cap): Listener {
  return {
    kind: 'claude',
    start: () => d.start(),
    stop: () => d.stop(),
    onPartial: (fn) => d.onPartial(({ text }: { text: string }) => fn(text)),
    onFinal: (fn) => d.onFinal(({ text }: { text: string }) => fn(text)),
    onState: (fn) => d.onState(({ state, reason }: { state: string; reason?: string }) => fn(state === 'listening' ? 'listening' : 'idle', reason)),
  };
}

function browserListener(): Listener | null {
  const w = typeof window !== 'undefined' ? (window as any) : null;
  const Rec = w && (w.SpeechRecognition || w.webkitSpeechRecognition);
  if (!Rec) return null;
  const rec = new Rec();
  rec.lang = 'es-ES';
  rec.interimResults = true;
  rec.continuous = false;
  const partial = new Set<(t: string) => void>(), final = new Set<(t: string) => void>(), state = new Set<(s: ListenState, r?: string) => void>();
  rec.onresult = (e: any) => {
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const r = e.results[i];
      (r.isFinal ? final : partial).forEach((f) => f(r[0].transcript));
    }
  };
  rec.onstart = () => state.forEach((f) => f('listening'));
  rec.onend = () => state.forEach((f) => f('idle', 'stopped'));
  rec.onerror = (e: any) => state.forEach((f) => f('idle', e.error));
  return {
    kind: 'browser',
    async start() { rec.start(); },
    async stop() { rec.stop(); },
    onPartial: (fn) => partial.add(fn),
    onFinal: (fn) => final.add(fn),
    onState: (fn) => state.add(fn),
  };
}

let listenerP: Promise<Listener | null> | null = null;
export function getListener(): Promise<Listener | null> {
  listenerP ??= capability('dictation').then((d) => (d ? claudeListener(d) : browserListener()));
  return listenerP;
}

// ---------------------------------------------------------------------------
// Preguntar a Claude desde la página

export interface SampleResult { text: string }
export type Sample = ((input: string | { role: 'user' | 'assistant'; content: string }[], opts?: Record<string, unknown>) => Promise<SampleResult>) & Record<string, unknown>;

export function getSample(): Promise<Sample | null> {
  return capability('sample');
}

/** Solo para pruebas. */
export function __resetVoice() { capCache.clear(); speakerP = null; listenerP = null; }
