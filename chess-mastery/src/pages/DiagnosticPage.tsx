import { useMemo, useState } from 'react';
import ExerciseRunner, { type ExerciseResult } from '../exercises/ExerciseRunner';
import { lessonsOfLevel } from '../curriculum';
import type { Exercise } from '../curriculum/types';
import { update } from '../progress/store';
import { recordAttempt, refreshAchievements } from '../progress/learning';
import { Link } from '../router';

/** Diagnóstico: 2 ejercicios de evaluación por concepto del nivel 0 (sin pistas). */
export default function DiagnosticPage() {
  const items = useMemo(() => lessonsOfLevel(0).flatMap((l) => {
    const ass = l.steps.find((s) => s.kind === 'assessment');
    const exs: Exercise[] = ass && ass.kind === 'assessment' ? ass.exercises : [];
    return exs.slice(0, 2).map((ex) => ({ ex, concept: l.concept, title: l.title }));
  }), []);
  const [i, setI] = useState(-1);
  const [res, setRes] = useState<boolean[]>([]);

  function done(r: ExerciseResult) {
    const next = [...res, r.correct];
    setRes(next);
    if (next.length === items.length) {
      const byConcept: Record<string, boolean> = {};
      items.forEach((it, k) => { byConcept[it.concept] = (byConcept[it.concept] ?? true) && next[k]; });
      update((p) => { p.diagnostic = { date: new Date().toISOString(), results: byConcept }; });
      items.forEach((it, k) => recordAttempt({ concept: it.concept, correct: next[k], hints: 0, xp: 5 }));
      refreshAchievements();
    }
    setTimeout(() => setI((x) => x + 1), 1200);
  }

  if (i < 0) return (
    <div style={{ maxWidth: 720 }}>
      <h1>Diagnóstico inicial</h1>
      <p className="muted">Vamos a comprobar qué fundamentos dominas: coordenadas, movimientos, capturas y valor de las piezas, jaque y mate, enroque, captura al paso, promoción y notación. Son {items.length} ejercicios cortos, sin pistas. Responde con sinceridad: no se trata de aprobar, sino de saber por dónde empezar.</p>
      <button className="btn primary" onClick={() => setI(0)}>Empezar</button>
    </div>
  );
  if (i >= items.length) {
    const byConcept: Record<string, { ok: boolean; title: string }> = {};
    items.forEach((it, k) => { byConcept[it.concept] = { ok: (byConcept[it.concept]?.ok ?? true) && res[k], title: it.title }; });
    return (
      <div style={{ maxWidth: 720 }}>
        <h1>Resultado del diagnóstico</h1>
        <div className="card stack">
          {Object.entries(byConcept).map(([c, v]) => (
            <div key={c} className="row between"><span>{v.title}</span><span className={`chip ${v.ok ? 'good' : 'warn'}`}>{v.ok ? 'Lo dominas' : 'Conviene estudiarlo'}</span></div>
          ))}
        </div>
        <p className="muted" style={{ marginTop: 12 }}>Los temas que dominas aparecerán marcados en la Academia y no se te recomendarán, aunque puedes repasarlos cuando quieras. El siguiente paso recomendado ya está en tu panel de inicio.</p>
        <Link to="/" className="btn primary">Ir al panel</Link>
      </div>
    );
  }
  const it = items[i];
  return (
    <div>
      <div className="row between"><h2>Diagnóstico · {it.title}</h2><span className="faint">{i + 1}/{items.length}</span></div>
      <ExerciseRunner key={i} exercise={it.ex} mode="evaluacion" concept={it.concept} silent onComplete={done} />
    </div>
  );
}
