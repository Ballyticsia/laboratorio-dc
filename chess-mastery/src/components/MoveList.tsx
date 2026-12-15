import { formatSan, type Notation } from '../chess/util';

interface Props {
  startFen: string;
  sans: string[];
  /** Número de jugadas aplicadas en la posición mostrada. */
  current: number;
  onSelect: (plies: number) => void;
  notation: Notation;
  classes?: (string | undefined)[];
}

/** Lista de jugadas navegable (también con flechas del teclado). */
export default function MoveList({ startFen, sans, current, onSelect, notation, classes }: Props) {
  const blackFirst = startFen.split(' ')[1] === 'b';
  let no = Number(startFen.split(' ')[5] || 1);
  const rows: { no: number; w?: number; b?: number }[] = [];
  let i = 0;
  if (blackFirst && sans.length) { rows.push({ no, b: 0 }); i = 1; no++; }
  for (; i < sans.length; i += 2) { rows.push({ no, w: i, b: i + 1 < sans.length ? i + 1 : undefined }); no++; }
  const cell = (k?: number) => k === undefined ? <span /> : (
    <button className={`${current === k + 1 ? 'cur' : ''} ${classes?.[k] ? 'cls-' + classes[k] : ''}`} onClick={() => onSelect(k + 1)}>{formatSan(sans[k], notation)}</button>
  );
  return (
    <div onKeyDown={(e) => {
      if (e.key === 'ArrowLeft') onSelect(Math.max(0, current - 1));
      if (e.key === 'ArrowRight') onSelect(Math.min(sans.length, current + 1));
    }} tabIndex={0} aria-label="Lista de jugadas">
      <div className="row between" style={{ marginBottom: 6 }}>
        <span className="faint small">Jugadas</span>
        <div className="row" style={{ gap: 4 }}>
          <button className="btn sm" onClick={() => onSelect(0)} aria-label="Inicio">⏮</button>
          <button className="btn sm" onClick={() => onSelect(Math.max(0, current - 1))} aria-label="Atrás">◀</button>
          <button className="btn sm" onClick={() => onSelect(Math.min(sans.length, current + 1))} aria-label="Adelante">▶</button>
          <button className="btn sm" onClick={() => onSelect(sans.length)} aria-label="Final">⏭</button>
        </div>
      </div>
      {sans.length === 0 ? <p className="faint small">Aún no hay jugadas.</p> : (
        <div className="moves-list">
          {rows.map((r) => [<span key={`n${r.no}`} className="no">{r.no}.</span>, <span key={`w${r.no}`}>{cell(r.w)}</span>, <span key={`b${r.no}`}>{cell(r.b)}</span>])}
        </div>
      )}
    </div>
  );
}
