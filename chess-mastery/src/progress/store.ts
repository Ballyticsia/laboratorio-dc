/**
 * Progreso persistente (localStorage), con exportación/importación en JSON.
 * Un único almacén observable; los componentes lo leen con useProgress().
 */
import { useSyncExternalStore } from 'react';
import type { Notation } from '../chess/util';

export interface Srs { reps: number; interval: number; ease: number; due: string }

export interface ConceptStat {
  attempts: number;
  correct: number;
  hints: number;
  mastery: number; // 0..1 (media móvil ponderada)
  lastSeen: string;
  transferOk: boolean; // resolvió un ejercicio en una posición distinta
  srs: Srs;
}

export interface LessonStat {
  status: 'en-curso' | 'completada' | 'dominada';
  step: number;
  bestScore: number; // 0..1 en la evaluación final
  attempts: number;
  updatedAt: string;
}

export interface ErrorEntry {
  id: string;
  fen: string;
  played: string; // SAN
  best?: string; // SAN propuesta por el motor
  concept: string;
  note: string;
  source: 'partida' | 'ejercicio' | 'diagnóstico';
  date: string;
  lossCp?: number;
  resolved: boolean;
  srs: Srs;
}

export interface PuzzleLog { key: string; concept: string; ok: boolean; date: string; rating: number }

export interface RushRun { date: string; mode: string; score: number; tried: number }

export interface GameRecord {
  id: string;
  date: string;
  pgn: string;
  startFen: string;
  sans: string[];
  playerColor: 'w' | 'b';
  mode: string;
  level: number;
  result: string; // "1-0", "0-1", "1/2-1/2", "*"
  reason: string;
  accuracy?: number;
  analyzed?: boolean;
}

export type Accent = 'rojo' | 'ambar' | 'azul' | 'verde' | 'violeta' | 'rosa' | 'turquesa';
export type BoardTheme = 'madera' | 'grafito' | 'bosque' | 'arena' | 'oceano' | 'marmol' | 'nogal' | 'lavanda' | 'contraste';
export type VegaStyle = 'cercana' | 'tranquila' | 'entusiasta' | 'exigente' | 'divertida';
export type TextSize = 'normal' | 'grande' | 'muy-grande';
/** Control de tiempo: '' = sin reloj; si no, "minutos+incremento". */
export type TimeControl = '' | '3+2' | '5+3' | '10+5' | '15+10' | '30+0';

export interface Settings {
  /** 'auto' sigue el tema de claude.ai o del sistema. */
  theme: 'auto' | 'dark' | 'light';
  /** Versión del diseño con la que se fijaron los valores por defecto. */
  designV: number;
  accent: Accent;
  textSize: TextSize;
  notation: Notation;
  palette: 'normal' | 'daltonico';
  boardTheme: BoardTheme;
  animations: boolean;
  sound: boolean;
  vibrate: boolean;
  showCoords: boolean;
  /** Puntos en las casillas a las que puede ir la pieza elegida. */
  showLegal: boolean;
  highlightLast: boolean;
  /** Pedir confirmación antes de jugar: evita toques accidentales en el celular. */
  confirmMove: 'nunca' | 'celular' | 'siempre';
  autoQueen: boolean;
  /** Valores por defecto al empezar una partida. */
  clock: TimeControl;
  defaultLevel: number;
  defaultColor: 'w' | 'b' | 'r';
  /** Nivel de ayuda visual del laboratorio y partidas: 3 = máxima, 0 = ninguna. */
  assist: number;
  /** Rutina mental: 'completa' (8 preguntas), 'breve' (3) o 'oculta'. */
  routine: 'completa' | 'breve' | 'oculta';
  aiTutor: boolean;
  /** Vega, la asistente que habla durante las partidas. */
  voiceOn: boolean;
  talk: 'poco' | 'normal' | 'mucho';
  voiceName: '' | 'buttery' | 'airy' | 'glassy' | 'rounded';
  voiceRate: number;
  vegaName: string;
  vegaStyle: VegaStyle;
  dailyGoal: number;
  name: string;
  /** Guardar el progreso en tu cuenta para verlo en el celular y en el computador. */
  sync: boolean;
}

/** Partida sin terminar: se puede continuar tras recargar o en otro dispositivo. */
export interface SavedGame {
  id: string;
  startFen: string;
  sans: string[];
  me: 'w' | 'b';
  level: number;
  mode: string;
  tc: string;
  clock: { w: number; b: number } | null;
  savedAt: string;
}

export interface Progress {
  version: 1;
  createdAt: string;
  xp: number;
  lessons: Record<string, LessonStat>;
  concepts: Record<string, ConceptStat>;
  errors: ErrorEntry[];
  games: GameRecord[];
  daily: { date: string; done: number; streak: number; lastActive: string; /** ejercicio del día ya hecho */ puzzle?: { key: string; ok: boolean } };
  history: { date: string; xp: number; solved: number; correct: number }[];
  achievements: string[];
  /** Contrarreloj de problemas: récord por modalidad y últimas sesiones. */
  rush: { best: Record<string, number>; runs: RushRun[] };
  /** Problemas por tema: tu puntuación de problemas, cuántos llevas y los últimos. */
  puzzles: { rating: number; n: number; log: PuzzleLog[] };
  diagnostic?: { date: string; results: Record<string, boolean> };
  settings: Settings;
  /** Momento del último cambio de ajustes (para elegir los más nuevos al sincronizar). */
  settingsAt: string;
  current: SavedGame | null;
  currentAt: string;
  /** Fecha del último «reiniciar progreso»; los datos anteriores a ella se descartan al sincronizar. */
  resetAt: string;
  updatedAt: string;
}

const KEY = 'chess-mastery-progress-v1';

/** Fecha local (AAAA-MM-DD). No usa UTC: en Chile, después de las 21:00 ya sería «mañana». */
export const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

export const DEFAULT_SETTINGS: Settings = {
  theme: 'auto', designV: 3, accent: 'rojo', textSize: 'normal',
  notation: 'es', palette: 'normal', boardTheme: 'madera', animations: true, sound: true, vibrate: true,
  showCoords: true, showLegal: true, highlightLast: true, confirmMove: 'nunca', autoQueen: false,
  clock: '', defaultLevel: 2, defaultColor: 'w',
  assist: 3, routine: 'completa', aiTutor: true, voiceOn: true, talk: 'normal', voiceName: '', voiceRate: 1.05,
  vegaName: 'Vega', vegaStyle: 'cercana', dailyGoal: 10, name: '', sync: true,
};

export function defaultProgress(): Progress {
  return {
    version: 1,
    createdAt: new Date().toISOString(),
    xp: 0,
    lessons: {},
    concepts: {},
    errors: [],
    games: [],
    daily: { date: today(), done: 0, streak: 0, lastActive: '' },
    history: [],
    achievements: [],
    rush: { best: {}, runs: [] },
    puzzles: { rating: 800, n: 0, log: [] },
    settings: { ...DEFAULT_SETTINGS },
    settingsAt: '',
    current: null,
    currentAt: '',
    resetAt: '',
    updatedAt: '',
  };
}

function load(): Progress {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(KEY) : null;
    if (!raw) return defaultProgress();
    return migrate(JSON.parse(raw));
  } catch {
    return defaultProgress();
  }
}

/** Completa campos ausentes (versiones antiguas o importaciones parciales). */
export function migrate(p: Partial<Progress>): Progress {
  const d = defaultProgress();
  if (!p || typeof p !== 'object') throw new Error('Archivo de progreso no válido');
  const settings = { ...d.settings, ...(p.settings ?? {}) };
  const designV = p.settings?.designV ?? 0;
  if (designV < 3) {
    // rediseños: los valores por defecto anteriores pasan a los nuevos, una sola vez (el resto de tus ajustes se conserva)
    if (designV < 2) {
      if (settings.accent === 'ambar') settings.accent = 'rojo';
      if (settings.boardTheme === 'grafito') settings.boardTheme = 'madera';
      if (settings.theme === 'dark') settings.theme = 'auto';
    }
    if (settings.accent === 'azul') settings.accent = 'rojo';
    settings.designV = 3;
  }
  return {
    ...d, ...p,
    version: 1,
    settings,
    daily: { ...d.daily, ...(p.daily ?? {}) },
    lessons: p.lessons ?? {}, concepts: p.concepts ?? {}, errors: p.errors ?? [], games: p.games ?? [],
    history: p.history ?? [], achievements: p.achievements ?? [],
    rush: { best: p.rush?.best ?? {}, runs: p.rush?.runs ?? [] },
    puzzles: { rating: p.puzzles?.rating ?? 800, n: p.puzzles?.n ?? 0, log: p.puzzles?.log ?? [] },
    settingsAt: p.settingsAt ?? '', current: p.current ?? null, currentAt: p.currentAt ?? '',
    resetAt: p.resetAt ?? '', updatedAt: p.updatedAt ?? '',
  };
}

let state: Progress = load();
const subs = new Set<() => void>();
/** Avisos de cambios hechos en ESTE dispositivo (los usa la sincronización). */
const localSubs = new Set<() => void>();

function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* almacenamiento lleno o privado */ }
  subs.forEach((s) => s());
}

export function getProgress(): Progress { return state; }

export function update(fn: (draft: Progress) => void) {
  const next: Progress = structuredClone(state);
  fn(next);
  const now = new Date().toISOString();
  if (JSON.stringify(next.settings) !== JSON.stringify(state.settings)) next.settingsAt = now;
  if (JSON.stringify(next.current) !== JSON.stringify(state.current)) next.currentAt = now;
  next.updatedAt = now;
  state = next;
  persist();
  localSubs.forEach((s) => s());
}

/** Reemplaza el estado con datos llegados de otro dispositivo (ya combinados). */
export function replaceState(p: Progress) { state = p; persist(); }

export function onLocalChange(fn: () => void) { localSubs.add(fn); return () => { localSubs.delete(fn); }; }

export function resetProgress() {
  const d = defaultProgress();
  d.settings = state.settings; // reiniciar el progreso no borra tus preferencias
  d.settingsAt = state.settingsAt;
  d.resetAt = d.updatedAt = new Date().toISOString();
  state = d;
  persist();
  localSubs.forEach((s) => s());
}

export function exportProgress(): string { return JSON.stringify(state, null, 2); }

export function importProgress(json: string) {
  let parsed;
  try { parsed = JSON.parse(json); } catch { throw new Error('el texto no es una copia de progreso válida'); }
  if (!parsed || parsed.version !== 1) throw new Error('versión de archivo desconocida');
  state = migrate(parsed);
  state.updatedAt = new Date().toISOString();
  persist();
  localSubs.forEach((s) => s());
}

export function useProgress(): Progress {
  return useSyncExternalStore((cb) => { subs.add(cb); return () => subs.delete(cb); }, () => state, () => state);
}

export function useSettings(): Settings { return useProgress().settings; }

/** Solo para pruebas: reemplaza el estado en memoria. */
export function __setState(p: Progress) { state = p; }
