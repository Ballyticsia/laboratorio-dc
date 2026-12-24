/**
 * Sonidos y vibración. Los sonidos se sintetizan con Web Audio (no hay archivos de audio):
 * un golpe seco de madera para mover, doble para capturar, un tono para el jaque…
 * Respetan los ajustes «Sonido» y «Vibración».
 */
import { getProgress } from '../progress/store';

export type Sfx = 'move' | 'capture' | 'check' | 'castle' | 'promote' | 'end' | 'good' | 'bad' | 'low-time' | 'select';

let ctx: AudioContext | null = null;
function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  try {
    ctx ??= new AC();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch { return null; }
}

/** Golpe corto de ruido filtrado: suena como una pieza apoyada en el tablero. */
function knock(a: AudioContext, at: number, freq: number, gain: number) {
  const len = Math.floor(a.sampleRate * 0.06);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 4);
  const src = a.createBufferSource();
  src.buffer = buf;
  const f = a.createBiquadFilter();
  f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 1.4;
  const g = a.createGain();
  g.gain.value = gain;
  src.connect(f).connect(g).connect(a.destination);
  src.start(at);
}

function tone(a: AudioContext, at: number, freq: number, dur: number, gain: number, type: OscillatorType = 'sine') {
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(gain, at + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(g).connect(a.destination);
  o.start(at); o.stop(at + dur + 0.02);
}

export function sfx(kind: Sfx) {
  if (!getProgress().settings.sound) return;
  const a = audio();
  if (!a) return;
  const t = a.currentTime + 0.005;
  switch (kind) {
    case 'move': knock(a, t, 900, 1.6); break;
    case 'select': knock(a, t, 1600, 0.35); break;
    case 'capture': knock(a, t, 700, 1.8); knock(a, t + 0.07, 1100, 1.3); break;
    case 'castle': knock(a, t, 900, 1.4); knock(a, t + 0.11, 900, 1.4); break;
    case 'check': knock(a, t, 900, 1.4); tone(a, t + 0.02, 880, 0.18, 0.08, 'triangle'); break;
    case 'promote': knock(a, t, 900, 1.4); tone(a, t + 0.03, 660, 0.12, 0.07); tone(a, t + 0.12, 990, 0.2, 0.07); break;
    case 'good': tone(a, t, 660, 0.14, 0.07); tone(a, t + 0.1, 880, 0.22, 0.07); break;
    case 'bad': tone(a, t, 300, 0.25, 0.08, 'triangle'); break;
    case 'end': tone(a, t, 523, 0.18, 0.08); tone(a, t + 0.16, 659, 0.18, 0.08); tone(a, t + 0.32, 784, 0.35, 0.08); break;
    case 'low-time': tone(a, t, 1200, 0.07, 0.05, 'square'); break;
  }
}

export function buzz(pattern: number | number[]) {
  if (!getProgress().settings.vibrate) return;
  try { navigator.vibrate?.(pattern); } catch { /* no disponible en este dispositivo */ }
}

/** Sonido (y vibración si es tuya) que corresponde a una jugada en SAN. */
export function moveFeedback(san: string, mine: boolean) {
  const kind: Sfx = san.includes('#') ? 'end'
    : san.includes('+') ? 'check'
    : san.includes('=') ? 'promote'
    : san.startsWith('O-O') ? 'castle'
    : san.includes('x') ? 'capture' : 'move';
  sfx(kind);
  if (mine) buzz(12);
  else if (kind === 'check' || kind === 'end') buzz([30, 40, 30]);
}
