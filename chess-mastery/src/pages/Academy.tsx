import { LEVELS, lessonsOfLevel } from '../curriculum';
import { useProgress } from '../progress/store';
import { Link } from '../router';

const STATUS_LABEL = { 'en-curso': 'En curso', completada: 'Completada (sin dominar)', dominada: 'Dominada' } as const;

export default function Academy() {
  const p = useProgress();
  return (
    <div>
      <div className="page-head">
        <h1>Academia</h1>
        <p>Ocho niveles progresivos. Cada lección sigue la misma secuencia: idea sencilla, explicación técnica, demostración, ejemplo paso a paso, ejercicio guiado, ejercicio independiente, corrección razonada, posición nueva y evaluación. Una lección solo cuenta como <strong>dominada</strong> cuando apruebas su evaluación sin pistas.</p>
        {!p.diagnostic && <Link to="/diagnostico" className="btn primary">Hacer el diagnóstico inicial</Link>}
      </div>
      <div className="grid cols-2">
        {LEVELS.map((lv) => {
          const ls = lessonsOfLevel(lv.level);
          const dom = ls.filter((l) => p.lessons[l.id]?.status === 'dominada').length;
          return (
            <div key={lv.level} className="card level-card">
              <div className="lvl-num">{lv.level}</div>
              <div className="faint small">NIVEL {lv.level}</div>
              <h2>{lv.title}</h2>
              <p className="muted small">{lv.goal}</p>
              {ls.length > 0 && <div className="bar good" style={{ marginBottom: 10 }}><div style={{ width: `${(dom / ls.length) * 100}%` }} /></div>}
              {ls.length === 0 && <p className="notice small">Lecciones de este nivel en preparación. Mientras tanto puedes entrenar sus contenidos con las herramientas de la app (partidas, laboratorio y análisis).</p>}
              <div className="stack" style={{ gap: 2 }}>
                {ls.map((l) => {
                  const st = p.lessons[l.id]?.status;
                  const known = lv.level === 0 && p.diagnostic?.results[l.concept] && !st;
                  return (
                    <Link key={l.id} to={`/leccion/${l.id}`} className="lesson-row">
                      <span className={`lesson-dot ${st ?? ''}`} title={st ? STATUS_LABEL[st] : 'Sin empezar'} />
                      <span style={{ flex: 1 }}>{l.title}</span>
                      {known && <span className="chip good">ya lo sabes</span>}
                      {st === 'dominada' && <span className="chip good">dominada</span>}
                      {st === 'completada' && <span className="chip warn">repasar</span>}
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
