import { ChevronRight, CircleCheckBig } from 'lucide-react';
import { LEVELS, lessonsOfLevel } from '../curriculum';
import { useProgress } from '../progress/store';
import { recommendedLesson } from '../progress/stats';
import { Link } from '../router';

const METHOD = ['Idea sencilla', 'Explicación técnica', 'Demostración', 'Ejemplo paso a paso', 'Ejercicio guiado', 'Ejercicio independiente', 'Corrección razonada', 'Posición nueva', 'Evaluación'];

export default function Academy() {
  const p = useProgress();
  const rec = recommendedLesson(p);
  const go = (n: number) => {
    const el = document.getElementById(`nivel-${n}`);
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (el && typeof el.scrollIntoView === 'function') el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  };
  return (
    <div className="academy">
      <div className="page-head">
        <h1>Academia</h1>
        <p>Ocho niveles, de las reglas al juego avanzado. Una lección cuenta como dominada solo cuando apruebas su evaluación sin pistas.</p>
        <ol className="method" aria-label="Pasos de cada lección">
          {METHOD.map((m, i) => <li key={m}>{m}{i < METHOD.length - 1 && <ChevronRight size={14} aria-hidden />}</li>)}
        </ol>
        <p className="method-short">Cada lección sigue nueve pasos: de la idea sencilla a la evaluación final.</p>
        {!p.diagnostic && <p style={{ marginTop: 14 }}><Link to="/diagnostico" className="btn primary">Hacer el diagnóstico inicial</Link> <span className="faint small">si ya sabes jugar, te salta lo que dominas</span></p>}
      </div>

      <ol className="lv-steps compact" aria-label="Niveles">
        {LEVELS.map((lv) => {
          const ls = lessonsOfLevel(lv.level);
          const dom = ls.filter((l) => p.lessons[l.id]?.status === 'dominada').length;
          const now = rec?.level === lv.level;
          return (
            <li key={lv.level} className={now ? 'now' : ''}>
              <button onClick={() => go(lv.level)}>
                <div className="bar ink"><div style={{ width: ls.length ? `${(dom / ls.length) * 100}%` : '0%' }} /></div>
                <span className="lv-n">Nivel {lv.level}{now && <em> · estás aquí</em>}</span>
                <span className="lv-t">{lv.title}</span>
              </button>
            </li>
          );
        })}
      </ol>

      {LEVELS.map((lv) => {
        const ls = lessonsOfLevel(lv.level);
        const dom = ls.filter((l) => p.lessons[l.id]?.status === 'dominada').length;
        return (
          <section key={lv.level} id={`nivel-${lv.level}`} className="toc-level" aria-labelledby={`lv-${lv.level}`}>
            <div className="toc-meta">
              <span className="lv-n">Nivel {lv.level}</span>
              <h2 id={`lv-${lv.level}`}>{lv.title}</h2>
              <p className="muted">{lv.goal}</p>
              {ls.length > 0
                ? <><div className="bar good"><div style={{ width: `${(dom / ls.length) * 100}%` }} /></div><span className="faint small">{dom} de {ls.length} dominadas</span></>
                : <p className="faint small">En preparación. Mientras tanto, entrena estos contenidos con partidas, el laboratorio y el análisis de tus partidas.</p>}
            </div>
            {ls.length > 0 && (
              <ol className="toc-lessons">
                {ls.map((l, i) => {
                  const st = p.lessons[l.id]?.status;
                  const known = lv.level === 0 && p.diagnostic?.results[l.concept] && !st;
                  const next = rec?.id === l.id;
                  return (
                    <li key={l.id}>
                      <Link to={`/leccion/${l.id}`} className={`toc-row ${st ?? ''} ${next ? 'next' : ''}`}>
                        <span className="toc-i">{lv.level}.{i + 1}</span>
                        <span className="toc-t">{l.title}</span>
                        {st === 'dominada' && <span className="toc-s good"><CircleCheckBig size={16} strokeWidth={2} />dominada</span>}
                        {st === 'completada' && <span className="toc-s warn">falta dominarla</span>}
                        {st === 'en-curso' && <span className="toc-s accent">en curso</span>}
                        {!st && next && <span className="toc-s accent">siguiente</span>}
                        {known && <span className="toc-s good">ya lo sabes</span>}
                      </Link>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>
        );
      })}
    </div>
  );
}
