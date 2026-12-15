import { useEffect, useState } from 'react';
import { Chess } from 'chess.js';
import type { Arrow, Mark } from '../board/Board';
import {
  ROUTINE_QUESTIONS, routineQ1, routineQ2, routineQ3, routineQ4, routineQ5, routineQ6, routineQ7, routineQ8, type RoutineAnswer,
} from '../tutor/coach';
import { formatSan, type Color } from '../chess/util';
import { useSettings, update } from '../progress/store';

interface Props {
  fen: string;
  me: Color;
  prevFen: string | null;
  lastSan: string | null;
  onShow: (v: { marks?: Mark[]; arrows?: Arrow[] }) => void;
}

/**
 * La rutina mental antes de cada jugada. Al principio guía con las 8 preguntas;
 * después se puede reducir a 3 o esconder, para interiorizar el proceso.
 */
export default function RoutinePanel({ fen, me, prevFen, lastSan, onShow }: Props) {
  const s = useSettings();
  const n = s.notation;
  const [open, setOpen] = useState<Record<number, RoutineAnswer | 'loading'>>({});
  const [cand, setCand] = useState('');
  const legal = new Chess(fen).moves();
  useEffect(() => { setOpen({}); setCand(''); }, [fen]);

  if (s.routine === 'oculta') return (
    <div className="card flat small row between">
      <span className="muted">Rutina mental oculta: hazla tú en silencio antes de cada jugada.</span>
      <button className="btn sm ghost" onClick={() => update((p) => { p.settings.routine = 'breve'; })}>Mostrar</button>
    </div>
  );

  const indices = s.routine === 'completa' ? [0, 1, 2, 3, 4, 5, 6, 7] : [1, 2, 3];

  async function reveal(i: number) {
    if (open[i] && open[i] !== 'loading') { const a = open[i] as RoutineAnswer; onShow({ marks: a.marks, arrows: a.arrows }); return; }
    setOpen((o) => ({ ...o, [i]: 'loading' }));
    let ans: RoutineAnswer;
    switch (i) {
      case 0: ans = routineQ1(prevFen, lastSan, n); break;
      case 1: ans = routineQ2(fen, me, n); break;
      case 2: ans = routineQ3(fen, me); break;
      case 3: ans = routineQ4(fen, n); break;
      case 4: ans = await routineQ5(fen, n); break;
      case 5: ans = cand ? await routineQ6(fen, cand, n) : { q: ROUTINE_QUESTIONS[5], a: 'Elige primero tu jugada candidata en el selector de abajo.' }; break;
      case 6: ans = cand ? routineQ7(fen, cand) : { q: ROUTINE_QUESTIONS[6], a: 'Elige primero tu jugada candidata.' }; break;
      default: ans = cand ? routineQ8(fen, cand) : { q: ROUTINE_QUESTIONS[7], a: 'Elige primero tu jugada candidata.' };
    }
    setOpen((o) => ({ ...o, [i]: ans }));
    onShow({ marks: ans.marks, arrows: ans.arrows });
  }

  return (
    <div className="card">
      <div className="row between">
        <h3 style={{ margin: 0 }}>Rutina antes de mover</h3>
        <div className="toggle" role="group" aria-label="Nivel de ayuda de la rutina">
          {(['completa', 'breve', 'oculta'] as const).map((r) => (
            <button key={r} className={s.routine === r ? 'on' : ''} onClick={() => update((p) => { p.settings.routine = r; })}>{r}</button>
          ))}
        </div>
      </div>
      <p className="faint small">Intenta responder tú primero; luego compara con la respuesta del profesor.</p>
      <ol className="routine" style={{ paddingLeft: 18, margin: 0 }}>
        {indices.map((i) => {
          const ans = open[i];
          return (
            <li key={i} className={ans ? 'done' : ''}>
              <span>{ROUTINE_QUESTIONS[i]}</span>{' '}
              <button className="btn sm ghost" onClick={() => reveal(i)}>{ans ? 'Mostrar en el tablero' : 'Comprobar'}</button>
              {ans === 'loading' && <div className="ans">Analizando…</div>}
              {ans && ans !== 'loading' && <div className="ans">{ans.a}</div>}
              {i === 4 && s.routine === 'completa' && (
                <div className="row" style={{ marginTop: 6 }}>
                  <span className="small muted">Mi candidata:</span>
                  <select value={cand} onChange={(e) => { setCand(e.target.value); setOpen((o) => { const c = { ...o }; delete c[5]; delete c[6]; delete c[7]; return c; }); }}>
                    <option value="">—</option>
                    {legal.map((m) => <option key={m} value={m}>{formatSan(m, n)}</option>)}
                  </select>
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
