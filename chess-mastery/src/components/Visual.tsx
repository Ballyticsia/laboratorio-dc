/**
 * Piezas visuales compartidas: color e icono de cada módulo, icono de cada paso del
 * método, anillo de progreso y el avatar del profesor.
 */
import {
  BookOpen, BookText, Brain, CirclePlay, ClipboardCheck, Compass, Crown, Flag, Grid3x3, Hand, Lightbulb,
  ListOrdered, Mountain, Shuffle, Target, Zap, type LucideIcon,
} from 'lucide-react';
import { useId, type CSSProperties, type ReactNode } from 'react';
import type { ModuleId, Phase } from '../curriculum/types';

export const MODULE_LOOK: Record<ModuleId, { color: string; icon: LucideIcon; name: string }> = {
  fundamentos: { color: '#2f7d4f', icon: Grid3x3, name: 'Fundamentos' },
  pensar: { color: '#6a4fb0', icon: Brain, name: 'Pensar antes de mover' },
  aperturas: { color: '#2b6cb0', icon: BookOpen, name: 'Aperturas' },
  tacticas: { color: '#d4560f', icon: Zap, name: 'Táctica' },
  estrategia: { color: '#0e7c86', icon: Compass, name: 'Estrategia' },
  mate: { color: '#c8102e', icon: Crown, name: 'Jaque mate' },
  finales: { color: '#8a5a1f', icon: Flag, name: 'Finales' },
  avanzado: { color: '#3d4b63', icon: Mountain, name: 'Cálculo' },
};

/** Color de un módulo como variable CSS (--mc), para que cada componente lo use a su manera. */
export const modStyle = (mod: ModuleId): CSSProperties => ({ ['--mc' as string]: MODULE_LOOK[mod].color });

export function ModuleIcon({ mod, size = 40, className = '' }: { mod: ModuleId; size?: number; className?: string }) {
  const L = MODULE_LOOK[mod];
  return (
    <span className={`mod-ico ${className}`} style={{ ...modStyle(mod), width: size, height: size }} aria-hidden>
      <L.icon size={Math.round(size * 0.5)} strokeWidth={2} />
    </span>
  );
}

export type Stage = 'entender' | 'practicar' | 'comprobar';
export const STAGE_LOOK: Record<Stage, { name: string; color: string }> = {
  entender: { name: 'Entender', color: '#b86e0b' },
  practicar: { name: 'Practicar', color: '#2457d6' },
  comprobar: { name: 'Comprobar', color: '#15803d' },
};

export const PHASE_LOOK: Record<Phase, { icon: LucideIcon; stage: Stage; name: string; verb: string }> = {
  intuitiva: { icon: Lightbulb, stage: 'entender', name: 'Idea sencilla', verb: 'Mira la idea' },
  tecnica: { icon: BookText, stage: 'entender', name: 'Explicación técnica', verb: 'Ponle nombre' },
  demostracion: { icon: CirclePlay, stage: 'entender', name: 'Demostración', verb: 'Mírala en acción' },
  ejemplo: { icon: ListOrdered, stage: 'entender', name: 'Ejemplo paso a paso', verb: 'Síguela paso a paso' },
  guiado: { icon: Hand, stage: 'practicar', name: 'Ejercicio guiado', verb: 'Hazlo con ayuda' },
  independiente: { icon: Target, stage: 'practicar', name: 'Ejercicio independiente', verb: 'Hazlo solo' },
  transferencia: { icon: Shuffle, stage: 'comprobar', name: 'Posición nueva', verb: 'Reconócela en otra posición' },
  evaluacion: { icon: ClipboardCheck, stage: 'comprobar', name: 'Evaluación', verb: 'Demuestra que la dominas' },
};

export function PhaseBadge({ phase }: { phase: Phase }) {
  const L = PHASE_LOOK[phase];
  return (
    <span className="phase-badge" style={{ ['--pc' as string]: STAGE_LOOK[L.stage].color }}>
      <L.icon size={16} strokeWidth={2.2} aria-hidden />
      <span>{STAGE_LOOK[L.stage].name} · {L.name}</span>
    </span>
  );
}

/** Anillo de progreso (0 a 1) con algo en el centro. */
export function ProgressRing({ value, size = 56, stroke = 5, color, children, label }: { value: number; size?: number; stroke?: number; color?: string; children?: ReactNode; label?: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  return (
    <span className="ring" style={{ width: size, height: size }} role={label ? 'img' : undefined} aria-label={label}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line)" strokeWidth={stroke} />
        {v > 0 && <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color ?? 'var(--accent)'} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={`${c * v} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />}
      </svg>
      <span className="ring-in">{children}</span>
    </span>
  );
}

/** El profesor de las lecciones: un dibujo propio, sencillo y amable. */
export function TeacherAvatar({ size = 40 }: { size?: number }) {
  const clip = `tav${useId().replace(/:/g, '')}`;
  return (
    <svg className="teacher-av" width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <circle cx="32" cy="32" r="32" fill="var(--teacher-bg)" />
      <clipPath id={clip}><circle cx="32" cy="32" r="32" /></clipPath>
      <g clipPath={`url(#${clip})`}>
        <path d="M8 64c2-12 11-18 24-18s22 6 24 18z" fill="#24324d" />
        <path d="M26 46l6 9 6-9z" fill="#fff" />
        <path d="M30.5 49.5h3l1 3-2.5 4-2.5-4z" fill="#c8102e" />
        <rect x="28" y="38" width="8" height="9" rx="3" fill="#e3a77f" />
        <circle cx="32" cy="29" r="13" fill="#f0c29c" />
        <path d="M19 28c0-10 6-15 13-15s14 4 13 14c-2-4-5-6-9-6-4 0-6 2-10 2-3 0-5 1-7 5z" fill="#4a3326" />
        <circle cx="26.5" cy="30" r="4.2" fill="rgba(255,255,255,.35)" stroke="#1d1d1d" strokeWidth="1.6" />
        <circle cx="37.5" cy="30" r="4.2" fill="rgba(255,255,255,.35)" stroke="#1d1d1d" strokeWidth="1.6" />
        <path d="M30.7 29.6h2.6" stroke="#1d1d1d" strokeWidth="1.6" />
        <circle cx="26.5" cy="30.3" r="1.2" fill="#1d1d1d" />
        <circle cx="37.5" cy="30.3" r="1.2" fill="#1d1d1d" />
        <path d="M27.5 36.2c2.6 2.2 6.4 2.2 9 0" stroke="#8a4b33" strokeWidth="1.7" fill="none" strokeLinecap="round" />
      </g>
    </svg>
  );
}
