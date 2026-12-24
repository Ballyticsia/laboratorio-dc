import { Check, ChevronRight } from 'lucide-react';
import { LEVELS, lessonsOfLevel } from '../curriculum';
import { useProgress } from '../progress/store';
import { Link } from '../router';

const STATUS_LABEL = { 'en-curso': 'En curso', completada: 'Completada, falta dominarla', dominada: 'Dominada' } as const;
const METHOD = ['Idea sencilla', 'Explicación técnica', 'Demostración', 'Ejemplo paso a paso', 'Ejercicio guiado', 'Ejercicio independiente', 'Corrección razonada', 'Posición nueva', 'Evaluación'];

export default function Academy() {
  const p = useProgress();
  return (
    <div>
      <div className="page-head">
        <h1>Academia</h1>
        <p>Ocho niveles, de las reglas al juego avanzado. Una lección cuenta como dominada solo cuando apruebas su evaluación sin pistas.</p>
        <ol className="method" aria-label="Pasos de cada lección">
          {METHOD.map((m, i) => <li key={m}>{m}{i < METHOD.length - 1 && <ChevronRight size={14} aria-hidden />}</li>)}
        </ol>
        <p className="method-short">Cada lección sigue nueve pasos: de la idea sencilla a la evaluación final.</p>
        {!p.diagnostic && <Link to="/diagnostico" className="btn primary" style={{ marginTop: 16 }}>Hacer el diagnóstico inicial</Link>}
      </div>
      <div className="levels">
        {LEVELS.map((lv) => {
          const ls = lessonsOfLevel(lv.level);
          const dom = ls.filter((l) => p.lessons[l.id]?.status === 'dominada').length;
          return (
            <section key={lv.level} className={`card level ${ls.length ? '' : 'soon'}`} aria-labelledby={`lv-${lv.level}`}>
              <header className="level-head">
                <span className="level-n" aria-hidden>{lv.level}</span>
                <div className="level-t">
                  <h2 id={`lv-${lv.level}`}>{lv.title}</h2>
                  <p className="muted small">{lv.goal}</p>
                </div>
                {ls.length > 0
                  ? <span className="level-p"><span className="small muted">{dom} de {ls.length} dominadas</span><span className="bar good"><span style={{ width: `${(dom / ls.length) * 100}%` }} /></span></span>
                  : <span className="chip">En preparación</span>}
              </header>
              {ls.length === 0 && <p className="faint small" style={{ margin: '10px 0 0' }}>Mientras tanto, entrena estos contenidos con partidas, el laboratorio y el análisis de tus partidas.</p>}
              {ls.length > 0 && (
                <div className="lesson-list">
                  {ls.map((l) => {
                    const st = p.lessons[l.id]?.status;
                    const known = lv.level === 0 && p.diagnostic?.results[l.concept] && !st;
                    return (
                      <Link key={l.id} to={`/leccion/${l.id}`} className="lesson-row" title={st ? STATUS_LABEL[st] : 'Sin empezar'}>
                        <span className={`lesson-dot ${st ?? ''}`} aria-hidden>{(st === 'completada' || st === 'dominada') && <Check size={12} strokeWidth={3} />}</span>
                        <span style={{ flex: 1, minWidth: 0 }}>{l.title}</span>
                        {known && <span className="chip good">ya lo sabes</span>}
                        {st === 'dominada' && <span className="chip good">dominada</span>}
                        {st === 'completada' && <span className="chip warn">repasar</span>}
                        {st === 'en-curso' && <span className="chip accent">en curso</span>}
                      </Link>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
