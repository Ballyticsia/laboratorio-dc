import { MessageCircle } from 'lucide-react';
import { LEVELS, lessonsOfLevel } from '../curriculum';
import { useProgress } from '../progress/store';
import { recommendedLesson } from '../progress/stats';
import { Link } from '../router';
import LessonCard from '../components/LessonCard';
import LevelPath from '../components/LevelPath';
import { MODULE_LOOK, ModuleIcon, PHASE_LOOK, STAGE_LOOK, modStyle, type Stage } from '../components/Visual';
import type { Phase } from '../curriculum/types';

/** El método de cada lección, agrupado en lo que haces en cada etapa. */
const METHOD: { stage: Stage; text: string; steps: (Phase | 'correccion')[] }[] = [
  { stage: 'entender', text: 'Ves la idea en el tablero, primero en palabras sencillas y luego con su explicación técnica, una demostración y un ejemplo paso a paso.', steps: ['intuitiva', 'tecnica', 'demostracion', 'ejemplo'] },
  { stage: 'practicar', text: 'La aplicas tú: primero con pistas, después solo. Si te equivocas, el profesor te explica por qué la jugada no funciona.', steps: ['guiado', 'independiente', 'correccion'] },
  { stage: 'comprobar', text: 'La reconoces en una posición que no has visto y apruebas una evaluación sin pistas. Recién ahí la lección cuenta como dominada.', steps: ['transferencia', 'evaluacion'] },
];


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
          {METHOD.map((m) => {
            const First = PHASE_LOOK[m.steps[0] as Phase].icon;
            return (
              <li key={m.stage} style={{ ['--pc' as string]: STAGE_LOOK[m.stage].color }}>
                <span className="m3-ico" aria-hidden><First size={20} strokeWidth={2} /></span>
                <h3>{STAGE_LOOK[m.stage].name}</h3>
                <p className="muted">{m.text}</p>
                <ol className="m3-steps">
                  {m.steps.map((ph) => {
                    n += 1;
                    const Ico = ph === 'correccion' ? MessageCircle : PHASE_LOOK[ph].icon;
                    return <li key={ph}><span className="m3-n" aria-hidden><Ico size={14} strokeWidth={2.2} /></span><span className="m3-k">{n}</span>{ph === 'correccion' ? 'Corrección razonada' : PHASE_LOOK[ph].name}</li>;
                  })}
                </ol>
              </li>
            );
          })}
        </ol>
      </section>

      <LevelPath current={rec?.level} onPick={go} />

      {LEVELS.map((lv) => {
        const ls = lessonsOfLevel(lv.level);
        const dom = ls.filter((l) => p.lessons[l.id]?.status === 'dominada').length;
        return (
          <section key={lv.level} id={`nivel-${lv.level}`} className="lv-sec" aria-labelledby={`lv-${lv.level}`} style={modStyle(lv.module)}>
            <header className="lv-head">
              <div className="lv-id">
                <ModuleIcon mod={lv.module} size={50} />
                <div>
                  <span className="lv-n">Nivel {lv.level} · {MODULE_LOOK[lv.module].name}</span>
                  <h2 id={`lv-${lv.level}`}>{lv.title}</h2>
                  <p className="muted">{lv.goal}</p>
                </div>
              </div>
              {ls.length > 0
                ? <div className="lv-prog"><div className="bar mod"><div style={{ width: `${(dom / ls.length) * 100}%` }} /></div><span className="faint small">{dom} de {ls.length} dominadas</span></div>
                : <p className="faint small">En preparación. Mientras tanto, entrena estos contenidos con partidas, el laboratorio y el análisis de tus partidas.</p>}
            </header>
            {ls.length > 0 && (
              <ol className="diagrams">
                {ls.map((l, i) => (
                  <li key={l.id}>
                    <LessonCard lesson={l} num={`${lv.level}.${i + 1}`} next={rec?.id === l.id} known={lv.level === 0 && !!p.diagnostic?.results[l.concept] && !p.lessons[l.id]} />
                  </li>
                ))}
              </ol>
            )}
          </section>
        );
      })}
    </div>
  );
}
