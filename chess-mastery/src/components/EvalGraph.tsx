import { useId, useState } from 'react';

/**
 * Gráfica de la ventaja durante la partida, vista desde un jugador (`pov`): arriba, la zona de su
 * ventaja en su color; abajo, la del rival. La escala es de «posibilidades de ganar» (como la de los
 * sitios de ajedrez), así que una ventaja pequeña se ve y un mate no aplasta el resto. Se toca o se
 * arrastra para ir a una jugada; al pasar el dedo o el ratón dice quién iba mejor y por cuánto.
 */
export interface EvalMark { ply: number; tone: 'warn' | 'bad' | 'good' }
export interface EvalSides { me: string; opp: string; meAdv: string; oppAdv: string }

const WHITE_SIDES: EvalSides = { me: 'Blancas', opp: 'Negras', meAdv: 'Ventaja de las blancas', oppAdv: 'Ventaja de las negras' };
const MATE_FROM = 9000; // por encima, la evaluación es un mate (el motor de la app usa ±10000; los datos de Carlsen, ±30000)

/** Centipeones → −1…1 (la misma curva que usa Lichess para su gráfica). */
const chance = (cp: number) => 2 / (1 + Math.exp(-0.00368208 * Math.max(-1500, Math.min(1500, cp)))) - 1;

/** Texto de la ventaja desde el punto de vista de `pov`: «Carlsen: clara ventaja (+1,4)». */
export function advantageText(cpWhite: number, pov: 'w' | 'b', s: EvalSides): string {
  const cp = pov === 'w' ? cpWhite : -cpWhite;
  const who = cp > 0 ? s.me : s.opp;
  const a = Math.abs(cp);
  if (a >= MATE_FROM) {
    // mate en N: el motor de la app usa 10000 − 10·N y los datos de Carlsen 30000 − N; el mate dado es justo 10000 o 30000
    const left = a > 20000 ? 30000 - a : Math.round((10000 - a) / 10);
    return left <= 0 ? `${who}: jaque mate` : `${who}: mate en ${left}`;
  }
  if (a < 30) return 'Igualado';
  const q = a < 100 ? 'ligera ventaja' : a < 250 ? 'clara ventaja' : 'va ganando';
  return `${who}: ${q} (+${(a / 100).toFixed(1).replace('.', ',')})`;
}

const moveLabel = (i: number) => (i === 0 ? 'Inicio' : `Jugada ${Math.ceil(i / 2)}${i % 2 ? '' : ' (negras)'}`);

export default function EvalGraph({ evals, marks, view, onGo, pov = 'w', sides = WHITE_SIDES, labelOf = moveLabel, title = 'Ventaja durante la partida' }: {
  evals: number[]; marks: EvalMark[]; view: number; onGo: (ply: number) => void;
  pov?: 'w' | 'b'; sides?: EvalSides; labelOf?: (i: number) => string; title?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const [hover, setHover] = useState<number | null>(null);
  const n = evals.length;
  if (n < 2) return null;
  const W = 600, H = 120, MID = H / 2;
  const x = (i: number) => (i / (n - 1)) * W;
  const y = (cp: number) => MID - (pov === 'w' ? 1 : -1) * chance(cp) * (MID - 6);
  const pts = evals.map((e, i) => `${x(i).toFixed(1)},${y(e).toFixed(1)}`).join(' ');
  const pct = (i: number) => (x(i) / W) * 100;
  const cur = Math.max(0, Math.min(n - 1, view));

  const indexAt = (e: React.PointerEvent<HTMLDivElement> | React.MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return Math.max(0, Math.min(n - 1, Math.round(((e.clientX - r.left) / r.width) * (n - 1))));
  };

  const moves = Math.ceil((n - 1) / 2);
  const step = [1, 2, 5, 10, 20, 40].find((st) => moves / st <= 8) ?? 50;
  const ticks: number[] = [];
  for (let m = step; m < moves; m += step) ticks.push(m);

  const tip = hover ?? null;
  const shown = tip ?? cur; // al pasar el ratón o el dedo, la cabecera dice esa jugada
  return (
    <figure className="eg">
      <figcaption className="eg-head">
        <b>{title}</b>
        <span className={`eg-now${tip !== null && tip !== cur ? ' peek' : ''}`} aria-hidden={tip !== null && tip !== cur}>
          {labelOf(shown)} · <strong>{advantageText(evals[shown], pov, sides)}</strong>
        </span>
      </figcaption>
      <div
        className="eg-plot" role="slider" tabIndex={0}
        aria-label={`${title}: toca o arrastra para ir a una jugada`} aria-valuemin={0} aria-valuemax={n - 1} aria-valuenow={cur}
        aria-valuetext={`${labelOf(cur)}. ${advantageText(evals[cur], pov, sides)}`}
        onClick={(e) => onGo(indexAt(e))}
        onPointerMove={(e) => { const i = indexAt(e); setHover(i); if (e.buttons === 1 && e.pointerType !== 'mouse') onGo(i); }}
        onPointerLeave={() => setHover(null)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') { e.preventDefault(); onGo(Math.max(0, cur - 1)); }
          if (e.key === 'ArrowRight') { e.preventDefault(); onGo(Math.min(n - 1, cur + 1)); }
          if (e.key === 'Home') { e.preventDefault(); onGo(0); }
          if (e.key === 'End') { e.preventDefault(); onGo(n - 1); }
        }}
      >
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden>
          <defs>
            <clipPath id={`${uid}t`}><rect x={0} y={0} width={W} height={MID} /></clipPath>
            <clipPath id={`${uid}b`}><rect x={0} y={MID} width={W} height={MID} /></clipPath>
          </defs>
          <polygon points={`0,${MID} ${pts} ${W},${MID}`} className="eg-me" clipPath={`url(#${uid}t)`} />
          <polygon points={`0,${MID} ${pts} ${W},${MID}`} className="eg-opp" clipPath={`url(#${uid}b)`} />
          <line x1={0} x2={W} y1={MID} y2={MID} className="eg-zero" vectorEffect="non-scaling-stroke" />
          <polyline points={pts} className="eg-line" vectorEffect="non-scaling-stroke" />
          {tip !== null && tip !== cur && <line x1={x(tip)} x2={x(tip)} y1={0} y2={H} className="eg-hov" vectorEffect="non-scaling-stroke" />}
          <line x1={x(cur)} x2={x(cur)} y1={0} y2={H} className="eg-cur" vectorEffect="non-scaling-stroke" />
        </svg>
        <span className="eg-side top">▲ {sides.meAdv}</span>
        <span className="eg-side bot">▼ {sides.oppAdv}</span>
        {marks.map((m) => <span key={m.ply} className={`eg-dot ${m.tone}`} style={{ left: `${pct(m.ply + 1)}%`, top: `${(y(evals[m.ply + 1]) / H) * 100}%` }} />)}
        <span className="eg-curdot" style={{ left: `${pct(cur)}%`, top: `${(y(evals[cur]) / H) * 100}%` }} />
        {tip !== null && tip !== cur && <span className="eg-hovdot" style={{ left: `${pct(tip)}%`, top: `${(y(evals[tip]) / H) * 100}%` }} />}
      </div>
      <div className="eg-x" aria-hidden>
        {ticks.map((m) => <span key={m} style={{ left: `${pct(Math.min(n - 1, 2 * m - 1))}%` }}>{m}</span>)}
      </div>
      <p className="eg-legend">
        <span><i className="eg-sw bad" />error</span>
        <span><i className="eg-sw warn" />imprecisión</span>
        <span>Los números de abajo son las jugadas. Toca la gráfica para ir a esa jugada.</span>
      </p>
    </figure>
  );
}
