import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { useEffect, useMemo, useRef } from 'react';
import { openingOf } from '../chess/openingNames';
import { formatSan, type Notation } from '../chess/util';

interface Props {
  startFen: string;
  sans: string[];
  /** Número de jugadas aplicadas en la posición mostrada. */
  current: number;
  onSelect: (plies: number) => void;
  notation: Notation;
  classes?: (string | undefined)[];
  /** Una sola fila desplazable (celular). */
  compact?: boolean;
}

/** Lista de jugadas navegable (también con flechas del teclado). */
export default function MoveList({ startFen, sans, current, onSelect, notation, classes, compact }: Props) {
  const strip = useRef<HTMLDivElement>(null);
  // apertura de la posición que se está viendo
  const opening = useMemo(() => openingOf(startFen, sans.slice(0, current)), [startFen, sans, current]);
  useEffect(() => {
    if (!compact) return;
    const el = strip.current?.querySelector('.cur') as HTMLElement | null;
    el?.scrollIntoView?.({ block: 'nearest', inline: 'center' });
  }, [compact, current, sans.length]);
  if (compact) {
    const blackFirst0 = startFen.split(' ')[1] === 'b';
    const no0 = Number(startFen.split(' ')[5] || 1);
    return (
      <>
      {opening && <div className="ms-open" aria-live="polite">{opening.name}</div>}
      <div className="move-strip" ref={strip} aria-label="Jugadas">
        <button className="btn sm" onClick={() => onSelect(Math.max(0, current - 1))} aria-label="Jugada anterior"><ChevronLeft size={18} /></button>
        <div className="move-strip-in">
          {sans.map((s, k) => {
            const ply = k + (blackFirst0 ? 1 : 0);
            const num = no0 + Math.floor(ply / 2);
            return (
              <span key={k}>
                {(ply % 2 === 0 || k === 0) && <span className="no">{num}.{ply % 2 === 1 ? '..' : ''}</span>}
                <button className={`${current === k + 1 ? 'cur' : ''} ${classes?.[k] ? 'cls-' + classes[k] : ''}`} onClick={() => onSelect(k + 1)}>{formatSan(s, notation)}</button>
              </span>
            );
          })}
        </div>
        <button className="btn sm" onClick={() => onSelect(Math.min(sans.length, current + 1))} aria-label="Jugada siguiente"><ChevronRight size={18} /></button>
      </div>
      </>
    );
  }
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
        <span className="faint small ml-head">Jugadas{opening && <> · <b className="ml-open">{opening.name}</b></>}</span>
        <div className="row" style={{ gap: 4 }}>
          <button className="btn sm" onClick={() => onSelect(0)} aria-label="Inicio"><ChevronsLeft size={18} /></button>
          <button className="btn sm" onClick={() => onSelect(Math.max(0, current - 1))} aria-label="Atrás"><ChevronLeft size={18} /></button>
          <button className="btn sm" onClick={() => onSelect(Math.min(sans.length, current + 1))} aria-label="Adelante"><ChevronRight size={18} /></button>
          <button className="btn sm" onClick={() => onSelect(sans.length)} aria-label="Final"><ChevronsRight size={18} /></button>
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
