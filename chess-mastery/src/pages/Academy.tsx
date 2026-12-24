import { BadgeCheck, CircleCheckBig, Dumbbell, Lightbulb } from 'lucide-react';
import { LEVELS, lessonsOfLevel } from '../curriculum';
import { lessonDiagram, exerciseCount } from '../curriculum/diagram';
import { useProgress } from '../progress/store';
import { recommendedLesson } from '../progress/stats';
import { Link } from '../router';
import MiniBoard from '../board/MiniBoard';

/** El método de cada lección, agrupado en lo que haces en cada etapa. */
const METHOD = [
  { ico: Lightbulb, title: 'Entender', text: 'Ves la idea en el tablero, primero en palabras sencillas y luego con su explicación técnica, una demostración y un ejemplo paso a paso.', steps: ['Idea sencilla', 'Explicación técnica', 'Demostración', 'Ejemplo paso a paso'] },
  { ico: Dumbbell, title: 'Practicar', text: 'La aplicas tú: primero con pistas, después solo. Si te equivocas, el profesor te explica por qué la jugada no funciona.', steps: ['Ejercicio guiado', 'Ejercicio independiente', 'Corrección razonada'] },
  { ico: BadgeCheck, title: 'Comprobar', text: 'La reconoces en una posición que no has visto y apruebas una evaluación sin pistas. Recién ahí la lección cuenta como dominada.', steps: ['Posición nueva', 'Evaluación'] },
];

const STATUS: Record<string, [string, string]> = {
  dominada: ['Dominada', 'good'],
  completada: ['Completada · falta dominarla', 'warn'],
  'en-curso': ['En curso', 'accent'],
};

export default function Academy() {
  const p = useProgress();
  const rec = recommendedLesson(p);
  const go = (n: number) => {
    const el = document.getElementById(`nivel-${n}`);
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (el && typeof el.scrollIntoView === 'function') el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  };
  let n = 0;
  return (
    <div className="academy">
      <div className="page-head">
        <h1>Academia</h1>
        <p>Ocho niveles, de las reglas al juego avanzado. Cada lección enseña una idea con su propio diagrama; tócala para empezar.</p>
        {!p.diagnostic && <p style={{ marginTop: 14 }}><Link to="/diagnostico" className="btn primary">Hacer el diagnóstico inicial</Link> <span className="faint small">si ya sabes jugar, te salta lo que dominas</span></p>}
      </div>

      <section className="method3" aria-labelledby="metodo">
        <h2 id="metodo">Cómo aprendes en cada lección</h2>
        <ol>
          {METHOD.map((m) => (
            <li key={m.title}>
              <span className="m3-ico" aria-hidden><m.ico size={20} strokeWidth={1.9} /></span>
              <h3>{m.title}</h3>
              <p className="muted">{m.text}</p>
              <ol className="m3-steps">
                {m.steps.map((s) => { n += 1; return <li key={s}><span className="m3-n">{n}</span>{s}</li>; })}
              </ol>
            </li>
          ))}
        </ol>
      </section>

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
          <section key={lv.level} id={`nivel-${lv.level}`} className="lv-sec" aria-labelledby={`lv-${lv.level}`}>
            <header className="lv-head">
              <div>
                <span className="lv-n">Nivel {lv.level}</span>
                <h2 id={`lv-${lv.level}`}>{lv.title}</h2>
                <p className="muted">{lv.goal}</p>
              </div>
              {ls.length > 0
                ? <div className="lv-prog"><div className="bar good"><div style={{ width: `${(dom / ls.length) * 100}%` }} /></div><span className="faint small">{dom} de {ls.length} dominadas</span></div>
                : <p className="faint small">En preparación. Mientras tanto, entrena estos contenidos con partidas, el laboratorio y el análisis de tus partidas.</p>}
            </header>
            {ls.length > 0 && (
              <ol className="diagrams">
                {ls.map((l, i) => {
                  const st = p.lessons[l.id]?.status;
                  const d = lessonDiagram(l);
                  const known = lv.level === 0 && p.diagnostic?.results[l.concept] && !st;
                  const next = rec?.id === l.id;
                  const status = st ? STATUS[st] : next ? ['Empieza por aquí', 'accent'] : known ? ['Ya lo sabes, según tu diagnóstico', 'good'] : null;
                  return (
                    <li key={l.id}>
                      <Link to={`/leccion/${l.id}`} className={`dg ${st ?? ''} ${next ? 'next' : ''}`}>
                        <span className="dg-board">
                          {d && <MiniBoard fen={d.fen} marks={d.marks} arrows={d.arrows} orientation={d.orientation} label={`Diagrama de la lección ${lv.level}.${i + 1}: ${l.title}`} />}
                          {st === 'dominada' && <span className="dg-badge" aria-hidden><CircleCheckBig size={18} strokeWidth={2.2} /></span>}
                        </span>
                        <span className="dg-cap"><span className="dg-i">{lv.level}.{i + 1}</span> {l.title}</span>
                        <span className="dg-sum">{l.summary}</span>
                        <span className="dg-meta">{l.steps.length} pasos · {exerciseCount(l)} ejercicios{status && <> · <span className={`dg-st ${status[1]}`}>{status[0]}</span></>}</span>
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
