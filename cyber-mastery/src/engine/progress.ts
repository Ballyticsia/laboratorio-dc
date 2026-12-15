// Persistencia del progreso en el almacenamiento local del navegador (localStorage)
// y exportación/importación como archivo JSON validado.

import type { Progress } from '../types';

export const STORAGE_KEY = 'cyber-mastery-progress-v1';
const MAX_IMPORT_BYTES = 2_000_000;

export function newProgress(): Progress {
  return {
    version: 1,
    createdAt: Date.now(),
    name: 'Estudiante',
    theme: 'dark',
    skills: {},
    solved: {},
    lessonsDone: {},
    sectionsSeen: {},
    missionsDone: {},
    missionState: {},
    projectsDone: {},
    ctfSolved: {},
    errors: [],
    reviews: {},
    assessments: [],
    studySeconds: {},
    weeklyGoalMinutes: 150,
    diagnosticDone: false,
    code: {},
    achievements: {},
  };
}

export function loadProgress(): Progress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return newProgress();
    const parsed = validateProgress(JSON.parse(raw));
    return parsed ?? newProgress();
  } catch {
    return newProgress();
  }
}

export function saveProgress(p: Progress) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
  } catch {
    /* almacenamiento lleno o bloqueado: el progreso sigue en memoria */
  }
}

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

/** Valida la forma del JSON importado. Rellena campos faltantes y descarta lo que no corresponde. */
export function validateProgress(data: unknown): Progress | null {
  if (!isObj(data) || data.version !== 1) return null;
  const base = newProgress();
  const out: Progress = { ...base };
  for (const key of Object.keys(base) as (keyof Progress)[]) {
    const v = data[key];
    const b = base[key];
    if (v === undefined) continue;
    if (Array.isArray(b)) { if (Array.isArray(v)) (out as any)[key] = v.slice(-2000); }
    else if (isObj(b)) { if (isObj(v)) (out as any)[key] = v; }
    else if (typeof v === typeof b) (out as any)[key] = v;
  }
  if (out.theme !== 'dark' && out.theme !== 'light') out.theme = 'dark';
  out.name = String(out.name).slice(0, 60);
  for (const [k, s] of Object.entries(out.skills)) {
    if (!isObj(s) || typeof s.mastery !== 'number' || !Array.isArray(s.recent)) delete out.skills[k];
    else s.mastery = Math.min(1, Math.max(0, s.mastery));
  }
  out.errors = out.errors.filter((e) => isObj(e) && typeof e.skill === 'string').slice(-500);
  return out;
}

export function exportProgress(p: Progress): string {
  return JSON.stringify({ ...p, exportedAt: new Date().toISOString(), app: 'Cyber Mastery AI' }, null, 2);
}

export function importProgress(text: string): { ok: true; progress: Progress } | { ok: false; error: string } {
  if (text.length > MAX_IMPORT_BYTES) return { ok: false, error: 'El archivo es demasiado grande para ser un progreso válido.' };
  try {
    const p = validateProgress(JSON.parse(text));
    if (!p) return { ok: false, error: 'El archivo no tiene el formato de progreso de Cyber Mastery (versión 1).' };
    return { ok: true, progress: p };
  } catch {
    return { ok: false, error: 'El archivo no es JSON válido.' };
  }
}
