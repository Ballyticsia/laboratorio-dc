/** Gráfica de la puntuación estimada partida a partida (SVG, sin librerías). */
export default function RatingChart({ points }: { points: { rating: number; date: string }[] }) {
  const W = 600, H = 150, PAD = 8;
  if (points.length < 2) return null;
  const vals = points.map((p) => p.rating);
  const lo = Math.floor((Math.min(...vals) - 20) / 50) * 50, hi = Math.ceil((Math.max(...vals) + 20) / 50) * 50;
  const x = (i: number) => PAD + (i / (points.length - 1)) * (W - PAD * 2);
  const y = (v: number) => PAD + (1 - (v - lo) / Math.max(1, hi - lo)) * (H - PAD * 2);
  const line = points.map((p, i) => `${x(i).toFixed(1)},${y(p.rating).toFixed(1)}`).join(' ');
  const last = points[points.length - 1];
  const fmt = (d: string) => new Date(d).toLocaleDateString('es', { day: 'numeric', month: 'short' });
  return (
    <figure className="rating-chart">
      <div className="rc-plot">
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={`Puntuación de ${points[0].rating} a ${last.rating} en ${points.length} partidas`}>
          {[lo, (lo + hi) / 2, hi].map((v) => <line key={v} x1={0} x2={W} y1={y(v)} y2={y(v)} className="rc-grid" vectorEffect="non-scaling-stroke" />)}
          <polygon points={`${x(0)},${H} ${line} ${x(points.length - 1)},${H}`} className="rc-area" />
          <polyline points={line} className="rc-line" vectorEffect="non-scaling-stroke" />
        </svg>
        <span className="rc-dot" style={{ left: `${(x(points.length - 1) / W) * 100}%`, top: `${(y(last.rating) / H) * 100}%` }} />
        <span className="rc-y top">{hi}</span><span className="rc-y bottom">{lo}</span>
      </div>
      <figcaption className="row between faint small"><span>{fmt(points[0].date)}</span><span>{points.length} partidas</span><span>{fmt(last.date)}</span></figcaption>
    </figure>
  );
}
