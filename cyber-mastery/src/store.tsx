// Estado global del estudiante (React Context) con persistencia automática.

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Exercise, Progress } from './types';
import { loadProgress, saveProgress, newProgress } from './engine/progress';
import { updateSkill, scheduleReview, dayKey } from './engine/adaptive';
import { ACHIEVEMENTS } from './data/achievements';

export interface TutorContext {
  route: string;
  lessonId?: string;
  lessonTitle?: string;
  section?: string;
  exercise?: { id: string; prompt: string; type: string; hints: string[]; hintsShown: number };
  code?: string;
  lastError?: string;
  terminalHistory?: string[];
}

interface Store {
  progress: Progress;
  update: (fn: (p: Progress) => Progress) => void;
  recordAttempt: (ex: Exercise, correct: boolean, given: string, diagnosis: string, hintsUsed: number) => void;
  reset: () => void;
  replace: (p: Progress) => void;
  tutorCtx: TutorContext;
  setTutorCtx: (patch: Partial<TutorContext>) => void;
  tutorOpen: boolean;
  openTutor: (prefill?: string) => void;
  closeTutor: () => void;
  tutorPrefill: string | null;
  consumePrefill: () => void;
  toast: (msg: string) => void;
  toasts: { id: number; msg: string }[];
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [progress, setProgress] = useState<Progress>(() => loadProgress());
  const [tutorCtx, setCtx] = useState<TutorContext>({ route: '/' });
  const [tutorOpen, setTutorOpen] = useState(false);
  const [tutorPrefill, setPrefill] = useState<string | null>(null);
  const [toasts, setToasts] = useState<{ id: number; msg: string }[]>([]);
  const toastId = useRef(0);

  const toast = useCallback((msg: string) => {
    const id = ++toastId.current;
    setToasts((t) => [...t, { id, msg }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4500);
  }, []);

  const update = useCallback((fn: (p: Progress) => Progress) => {
    setProgress((prev) => {
      let next = fn(prev);
      // logros
      for (const a of ACHIEVEMENTS) {
        if (!next.achievements[a.id] && a.test(next)) {
          next = { ...next, achievements: { ...next.achievements, [a.id]: Date.now() } };
          setTimeout(() => toast(`🏅 Logro desbloqueado: ${a.title}`), 0);
        }
      }
      return next;
    });
  }, [toast]);

  useEffect(() => { saveProgress(progress); }, [progress]);
  useEffect(() => { document.documentElement.dataset.theme = progress.theme; }, [progress.theme]);

  // Tiempo de estudio activo: cuenta solo si la pestaña está visible y hubo interacción en los últimos 2 minutos.
  useEffect(() => {
    let last = Date.now();
    const mark = () => { last = Date.now(); };
    ['pointerdown', 'keydown', 'scroll'].forEach((e) => window.addEventListener(e, mark, { passive: true }));
    const iv = setInterval(() => {
      if (document.visibilityState === 'visible' && Date.now() - last < 120_000) {
        const k = dayKey();
        setProgress((p) => ({ ...p, studySeconds: { ...p.studySeconds, [k]: (p.studySeconds[k] ?? 0) + 15 } }));
      }
    }, 15_000);
    return () => { clearInterval(iv); ['pointerdown', 'keydown', 'scroll'].forEach((e) => window.removeEventListener(e, mark)); };
  }, []);

  const setTutorCtx = useCallback((patch: Partial<TutorContext>) => setCtx((c) => ({ ...c, ...patch })), []);

  const recordAttempt = useCallback((ex: Exercise, correct: boolean, given: string, diagnosis: string, hintsUsed: number) => {
    update((p) => {
      const firstTry = !p.solved[ex.id] && !p.errors.some((e) => e.exerciseId === ex.id);
      const next: Progress = { ...p, skills: { ...p.skills, [ex.skill]: updateSkill(p.skills[ex.skill], correct, hintsUsed) } };
      if (correct) {
        if (!p.solved[ex.id]) next.solved = { ...p.solved, [ex.id]: { ts: Date.now(), hintsUsed, firstTry } };
        const quality = hintsUsed === 0 ? 3 : hintsUsed === 1 ? 2 : 1;
        next.reviews = { ...p.reviews, [ex.id]: scheduleReview(p.reviews[ex.id], ex.id, quality as 1 | 2 | 3) };
      } else {
        next.errors = [...p.errors, { ts: Date.now(), exerciseId: ex.id, skill: ex.skill, given: given.slice(0, 500), diagnosis }].slice(-500);
        if (p.reviews[ex.id]) next.reviews = { ...p.reviews, [ex.id]: scheduleReview(p.reviews[ex.id], ex.id, 0) };
      }
      return next;
    });
  }, [update]);

  const value = useMemo<Store>(() => ({
    progress,
    update,
    recordAttempt,
    reset: () => setProgress({ ...newProgress(), theme: progress.theme }),
    replace: (p) => setProgress(p),
    tutorCtx,
    setTutorCtx,
    tutorOpen,
    openTutor: (prefill) => { if (prefill) setPrefill(prefill); setTutorOpen(true); },
    closeTutor: () => setTutorOpen(false),
    tutorPrefill,
    consumePrefill: () => setPrefill(null),
    toast,
    toasts,
  }), [progress, update, recordAttempt, tutorCtx, setTutorCtx, tutorOpen, tutorPrefill, toast, toasts]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore fuera de StoreProvider');
  return s;
}
