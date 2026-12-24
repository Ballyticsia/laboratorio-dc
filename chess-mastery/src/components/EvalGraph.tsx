/** Gráfica de la ventaja: blanco arriba cuando ganan las blancas, negro abajo cuando ganan las negras. */
export interface EvalMark { ply: number; tone: 'warn' | 'bad' | 'good' }

export default function EvalGraph({ evals, marks, view, onGo, label = 'Gráfica de la ventaja; toca para ir a esa jugada' }: {
  evals: number[]; marks: EvalMark[]; view: number; onGo: (ply: number) => void; label?: string;
}) {
  const n = evals.length;
  if (n < 2) return null;
  const W = 600, H = 110;
  const x = (i: number) => (i / (n - 1)) * W;
  const y = (cp: number) => H / 2 - (Math.max(-1000, Math.min(1000, cp)) / 1000) * (H / 2 - 4);
  const pts = evals.map((e, i) => `${x(i).toFixed(1)},${y(e).toFixed(1)}`).join(' ');
  function pick(e: React.MouseEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    onGo(Math.max(0, Math.min(n - 1, Math.round(((e.clientX - r.left) / r.width) * (n - 1)))));
  }
  return (
    <div className="eval-graph" onClick={pick} role="slider" aria-label={label} aria-valuemin={0} aria-valuemax={n - 1} aria-valuenow={view} tabIndex={0}
      onKeyDown={(e) => { if (e.key === 'ArrowLeft') onGo(Math.max(0, view - 1)); if (e.key === 'ArrowRight') onGo(Math.min(n - 1, view + 1)); }}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden>
        <polygon points={`0,${H} ${pts} ${W},${H}`} className="eg-white" />
        <line x1={0} x2={W} y1={H / 2} y2={H / 2} className="eg-mid" vectorEffect="non-scaling-stroke" />
        <line x1={x(view)} x2={x(view)} y1={0} y2={H} className="eg-cur" vectorEffect="non-scaling-stroke" />
      </svg>
      {marks.map((m) => <span key={m.ply} className={`eg-dot ${m.tone}`} style={{ left: `${(x(m.ply + 1) / W) * 100}%`, top: `${(y(evals[m.ply + 1]) / H) * 100}%` }} />)}
    </div>
  );
}
