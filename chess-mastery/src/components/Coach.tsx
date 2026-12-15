import type { ReactNode } from 'react';
import type { CoachMsg } from '../tutor/coach';

export function CoachBubble({ msg, children }: { msg?: CoachMsg; children?: ReactNode }) {
  return (
    <div className="coach-msg">
      <div className="coach-avatar" aria-hidden>P</div>
      <div className={`coach-bubble ${msg?.tone ?? ''}`}>{msg ? <Rich text={msg.text} /> : children}</div>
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
