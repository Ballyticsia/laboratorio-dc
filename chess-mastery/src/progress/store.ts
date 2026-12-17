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

export interface Settings {
  theme: 'dark' | 'light';
  notation: Notation;
  palette: 'normal' | 'daltonico';
  boardTheme: 'grafito' | 'bosque' | 'arena' | 'oceano';
  animations: boolean;
  sound: boolean;
  showCoords: boolean;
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
  dailyGoal: number;
  name: string;
}

export interface Progress {
  version: 1;
  createdAt: string;
  xp: number;
  lessons: Record<string, LessonStat>;
  concepts: Record<string, ConceptStat>;
  errors: ErrorEntry[];
  games: GameRecord[];
  daily: { date: string; done: number; streak: number; lastActive: string };
  history: { date: string; xp: number; solved: number; correct: number }[];
  achievements: string[];
  diagnostic?: { date: string; results: Record<string, boolean> };
  settings: Settings;
}

const KEY = 'chess-mastery-progress-v1';

export const today = () => new Date().toISOString().slice(0, 10);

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
    settings: {
      theme: typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark',
      notation: 'es', palette: 'normal', boardTheme: 'grafito', animations: true, sound: true,
      showCoords: true, assist: 3, routine: 'completa', aiTutor: true, voiceOn: true, talk: 'normal', voiceName: '', voiceRate: 1.05, dailyGoal: 10, name: '',
    },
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
  return {
    ...d, ...p,
    version: 1,
    settings: { ...d.settings, ...(p.settings ?? {}) },
    daily: { ...d.daily, ...(p.daily ?? {}) },
    lessons: p.lessons ?? {}, concepts: p.concepts ?? {}, errors: p.errors ?? [], games: p.games ?? [],
    history: p.history ?? [], achievements: p.achievements ?? [],
  };
}

let state: Progress = load();
const subs = new Set<() => void>();

function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* almacenamiento lleno o privado */ }
  subs.forEach((s) => s());
}

export function getProgress(): Progress { return state; }

export function update(fn: (draft: Progress) => void) {
  const next: Progress = structuredClone(state);
  fn(next);
  state = next;
  persist();
}

export function resetProgress() { state = defaultProgress(); persist(); }

export function exportProgress(): string { return JSON.stringify(state, null, 2); }

export function importProgress(json: string) {
  const parsed = JSON.parse(json);
  if (parsed.version !== 1) throw new Error('Versión de archivo desconocida');
  state = migrate(parsed);
  persist();
}

export function useProgress(): Progress {
  return useSyncExternalStore((cb) => { subs.add(cb); return () => subs.delete(cb); }, () => state, () => state);
}

export function useSettings(): Settings { return useProgress().settings; }

/** Solo para pruebas: reemplaza el estado en memoria. */
export function __setState(p: Progress) { state = p; }
