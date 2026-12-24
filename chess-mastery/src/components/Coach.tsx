import type { ReactNode } from 'react';
import { Check, CircleHelp, TriangleAlert, X } from 'lucide-react';
import type { CoachMsg } from '../tutor/coach';
import { TeacherAvatar } from './Visual';

const TONE_ICON = { good: Check, bad: X, question: CircleHelp, warn: TriangleAlert } as const;

export function CoachBubble({ msg, children, name }: { msg?: CoachMsg; children?: ReactNode; name?: string }) {
  const Ico = msg?.tone ? TONE_ICON[msg.tone as keyof typeof TONE_ICON] : undefined;
  return (
    <div className="coach-msg">
      <TeacherAvatar size={38} />
      <div className={`coach-bubble ${msg?.tone ?? ''}`}>
        {name && <span className="coach-name">{name}</span>}
        {Ico && <span className="tone-ico" aria-hidden><Ico size={13} strokeWidth={3} /></span>}
        {msg ? <Rich text={msg.text} /> : children}
      </div>
    </div>
  );
}

/** Texto con **negritas** y saltos de párrafo. */
export function Rich({ text }: { text: string }) {
  const paras = text.split(/\n\n+/);
  return (
    <div className="prose">
      {paras.map((p, i) => (
        <p key={i}>
          {p.split(/(\*\*[^*]+\*\*)/g).map((t, j) => (t.startsWith('**') ? <strong key={j}>{t.slice(2, -2)}</strong> : <span key={j}>{t}</span>))}
        </p>
      ))}
    </div>
  );
}

export function HintMeter({ used, max = 5 }: { used: number; max?: number }) {
  return (
    <div className="hint-steps" title={`Pistas usadas: ${used} de ${max}`} aria-label={`Pistas usadas: ${used} de ${max}`}>
      {Array.from({ length: max }, (_, i) => <i key={i} className={i < used ? 'on' : ''} />)}
    </div>
  );
}

export function MarkLegend() {
  return (
    <div className="legend">
      <span><i style={{ background: 'var(--m-attack)' }} />atacada</span>
      <span><i style={{ background: 'var(--m-hanging)' }} />se puede perder</span>
      <span><i style={{ background: 'var(--m-defend)' }} />defendida</span>
      <span><i style={{ background: 'var(--m-controlled)' }} />casilla controlada ✕</span>
      <span><i style={{ background: 'radial-gradient(circle, var(--m-escape) 0 32%, transparent 34%)' }} />escape libre</span>
      <span><i style={{ background: 'var(--m-target)' }} />objetivo</span>
    </div>
  );
}
