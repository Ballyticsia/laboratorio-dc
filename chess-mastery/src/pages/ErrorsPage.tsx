import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useState } from 'react';
import Board from '../board/Board';
import { useProgress, today, update } from '../progress/store';
import { reviewError } from '../progress/learning';
import { conceptName, lessonForConcept } from '../curriculum';
import { formatSan } from '../chess/util';
import PositionTrainer from '../components/PositionTrainer';
import { Link } from '../router';

export default function ErrorsPage() {
  const p = useProgress();
  const n = p.settings.notation;
  const [filter, setFilter] = useState<'pendientes' | 'hoy' | 'resueltos'>('pendientes');
  const [active, setActive] = useState<string | null>(null);
  const list = p.errors.filter((e) => (filter === 'resueltos' ? e.resolved : !e.resolved && (filter === 'pendientes' || e.srs.due <= today())));
  const byConcept: Record<string, number> = {};
  for (const e of p.errors) if (!e.resolved) byConcept[e.concept] = (byConcept[e.concept] ?? 0) + 1;
  const err = active ? p.errors.find((e) => e.id === active) : null;

  if (err) return (
    <div>
      <button className="btn ghost sm back" onClick={() => setActive(null)}><ArrowLeft size={16} />Historial</button>
      <h2 style={{ marginTop: 10 }}>{conceptName(err.concept)}</h2>
      <p className="muted small">{err.note}</p>
      <PositionTrainer key={err.id} fen={err.fen} played={err.played.startsWith('(') ? undefined : err.played} onSolved={(h, ok) => reviewError(err.id, ok, h)} />
      <div className="row" style={{ marginTop: 10 }}>
        {(() => { const next = list.find((e) => e.id !== err.id); return next ? <button className="btn primary" onClick={() => setActive(next.id)}>Siguiente error<ArrowRight size={16} /></button> : null; })()}
      </div>
    </div>
  );

  return (
    <div>
      <div className="page-head"><h1>Historial de errores</h1><p>Cada error de tus partidas y ejercicios se convierte en un problema. Vuelve a jugar la posición hasta resolverla: cuando la resuelvas bien en dos repasos espaciados, se marca como superado.</p></div>
      <div className="grid cols-2">
        <div className="card">
          <h3>Errores por concepto</h3>
          {Object.keys(byConcept).length === 0 ? <p className="faint">Sin errores pendientes.</p> : Object.entries(byConcept).sort((a, b) => b[1] - a[1]).map(([c, k]) => {
            const l = lessonForConcept(c);
            return (
              <div key={c} className="row between small" style={{ marginBottom: 6 }}>
                <span>{conceptName(c)}</span>
                <span className="row"><span className={`chip ${k >= 3 ? 'bad' : ''}`}>{k}</span>{l && <Link to={`/leccion/${l.id}`} className="btn sm">Lección</Link>}</span>
              </div>
            );
          })}
          {Object.values(byConcept).some((k) => k >= 3) && <p className="notice small">Hay conceptos con errores repetidos: el panel de inicio y el repaso del día te propondrán ejercicios específicos sobre ellos.</p>}
        </div>
        <div className="card">
          <div className="toggle">{(['pendientes', 'hoy', 'resueltos'] as const).map((f) => <button key={f} className={filter === f ? 'on' : ''} onClick={() => setFilter(f)}>{f === 'hoy' ? 'para repasar hoy' : f}</button>)}</div>
          {list.length > 0 && filter !== 'resueltos' && <button className="btn primary" style={{ marginLeft: 10 }} onClick={() => setActive(list[0].id)}>Entrenar ({list.length})</button>}
          <p className="faint small" style={{ marginTop: 8 }}>{list.length} error{list.length === 1 ? '' : 'es'}</p>
        </div>
      </div>
      <div className="grid cols-3" style={{ marginTop: 14 }}>
        {list.slice(0, 60).map((e) => (
          <div key={e.id} className="card" style={{ padding: 12 }}>
            <div style={{ pointerEvents: 'none' }}><Board fen={e.fen} orientation={e.fen.split(' ')[1] as 'w' | 'b'} /></div>
            <div className="small" style={{ marginTop: 8 }}><strong>{conceptName(e.concept)}</strong></div>
            <div className="faint small">{e.source} · {new Date(e.date).toLocaleDateString('es')} · jugaste {e.played.startsWith('(') ? e.played : formatSan(e.played, n)}</div>
            <div className="row" style={{ marginTop: 8 }}>
              <button className="btn sm primary" onClick={() => setActive(e.id)}>Resolver</button>
              {!e.resolved && <button className="btn sm ghost" onClick={() => update((pp) => { const x = pp.errors.find((y) => y.id === e.id); if (x) x.resolved = true; })}>Descartar</button>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
