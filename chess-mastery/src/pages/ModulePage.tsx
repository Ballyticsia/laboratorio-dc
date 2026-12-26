import { ArrowLeft, Puzzle, Shuffle } from 'lucide-react';
import { useMemo, useState } from 'react';
import { LESSONS, conceptName, lessonsById } from '../curriculum';
import type { Exercise, Lesson, ModuleId } from '../curriculum/types';
import ExerciseRunner, { type ExerciseResult } from '../exercises/ExerciseRunner';
import { useProgress } from '../progress/store';
import { Link } from '../router';
import LessonCard from '../components/LessonCard';
import { MODULE_LOOK, ModuleIcon, ProgressRing, modStyle } from '../components/Visual';

type PageModule = 'tacticas' | 'estrategia' | 'medio' | 'finales' | 'mate' | 'pensar';

/** Cada tema del módulo con las lecciones que lo enseñan (un tema sin lecciones aparece como «próximamente»). */
type Topic = [name: string, lessons: string[]];

export const MODULE_META: Record<PageModule, { title: string; intro: string; modules: ModuleId[]; topics: Topic[] }> = {
  pensar: {
    title: 'Pensar antes de mover', modules: ['pensar'],
    intro: 'La rutina mental que ordena cada decisión: qué cambió, qué amenaza el rival, qué piezas están sueltas, qué jugadas candidatas tengo y si mi jugada es segura.',
    topics: [['Observar la jugada del rival', ['n1-observar']], ['Piezas desprotegidas', ['n1-desprotegidas']], ['Control de casillas', ['n1-control']], ['Jugada segura', ['n1-segura']], ['Jugadas candidatas', ['n1-candidatas']], ['Intenciones del rival', ['n1-intenciones']]],
  },
  tacticas: {
    title: 'Entrenamiento táctico', modules: ['tacticas'],
    intro: 'Golpes tácticos que ganan material o dan mate. Primero aprendes a reconocer el patrón; después lo encuentras solo en posiciones nuevas.',
    topics: [['Ataque doble', ['n3-horquilla']], ['Horquilla', ['n3-horquilla']], ['Clavada', ['n3-clavada']], ['Enfilada', ['n3-enfilada']], ['Ataque y jaque descubierto', ['n3-descubierto']], ['Jaque doble', ['n3-descubierto']], ['Desviación', ['n3-desviacion']], ['Atracción', ['n3-atraccion']], ['Eliminación del defensor', ['n3-eliminacion']], ['Sobrecarga', ['n3-sobrecarga']], ['Interferencia', ['n3-interferencia']], ['Jugadas intermedias', ['n3-intermedia']], ['Piezas atrapadas', ['n3-atrapadas']]],
  },
  estrategia: {
    title: 'Entrenamiento estratégico', modules: ['estrategia'],
    intro: 'Cuando no hay táctica, hay que hacer un plan: mejorar la peor pieza, ocupar columnas abiertas, crear debilidades y decidir cuándo cambiar piezas.',
    topics: [['Actividad de las piezas', ['n4-peor-pieza']], ['Columnas abiertas', ['n4-columnas']], ['Casillas fuertes y puestos avanzados', ['n4-puestos']], ['Estructuras de peones', ['n4-estructuras']], ['Alfil bueno y malo', ['n4-alfiles']], ['Cuándo cambiar piezas', ['n4-cambios']], ['Ventaja de espacio', ['n4-cambios']]],
  },
  medio: {
    title: 'Medio juego', modules: ['estrategia', 'avanzado'],
    intro: 'El medio juego combina plan y cálculo: ataque al rey, juego en el flanco, coordinación de piezas y transición al final.',
    topics: [['Ataque al rey enrocado', ['n7-ataque-rey']], ['Coordinación de piezas', ['n7-ataque-rey']], ['Juego de minorías', ['n7-rupturas']], ['Rupturas de peones', ['n7-rupturas']], ['Transición al final', ['n4-cambios']]],
  },
  finales: {
    title: 'Finales', modules: ['finales'],
    intro: 'Con poco material cada tiempo cuenta. Aprende la oposición, la regla del cuadrado, los finales de torre esenciales y a convertir la ventaja.',
    topics: [['Oposición', ['n6-oposicion']], ['Regla del cuadrado', ['n6-cuadrado']], ['Peones pasados', ['n6-cuadrado']], ['Zugzwang y triangulación', ['n6-zugzwang']], ['Lucena', ['n6-torres']], ['Philidor', ['n6-torres']], ['Finales de torres', ['n6-torres']], ['Piezas menores', ['n6-piezas-menores']]],
  },
  mate: {
    title: 'Academia de jaque mate', modules: ['mate'],
    intro: 'Dar mate es quitarle al rey todas las casillas. Aquí aprendes a ver las casillas de escape, a construir redes de mate y los mates básicos con dama y con torre.',
    topics: [['Casillas de escape', ['n5-escape']], ['Mate del pasillo', ['n5-escape']], ['Mate de la escalera', ['n5-escalera']], ['Dama y rey contra rey', ['n5-basicos']], ['Torre y rey contra rey', ['n5-basicos']], ['Mate del pastor y su defensa', ['n2-pastor']], ['Mate árabe', ['n5-arabe-anastasia']], ['Mate de Anastasia', ['n5-arabe-anastasia']], ['Mate de Boden', ['n5-boden-asfixiado']], ['Mate asfixiado', ['n5-boden-asfixiado']], ['Mate en 1, 2 y 3', ['n5-patrones', 'n5-boden-asfixiado', 'n5-arabe-anastasia']]],
  },
};


export default function ModulePage({ module }: { module: PageModule }) {
  const meta = MODULE_META[module];
  const p = useProgress();
  const lessons = LESSONS.filter((l) => meta.modules.includes(l.module));
  const [practice, setPractice] = useState(false);

  // Cada tema enlaza con la lección que lo enseña; los que aún no tienen lección se muestran como «próximamente».
  const topics = meta.topics.map(([name, ids]) => ({ name, lesson: ids.map((id) => lessonsById[id]).find(Boolean) }));
  const pending = topics.filter((t) => !t.lesson).map((t) => t.name);

  const main = meta.modules[0];
  const dom = lessons.filter((l) => p.lessons[l.id]?.status === 'dominada').length;
  return (
    <div style={modStyle(main)}>
      <div className="page-head mod-head">
        <ModuleIcon mod={main} size={64} />
        <div>
          <h1>{meta.title}</h1>
          <p>{meta.intro}</p>
        </div>
        {lessons.length > 0 && (
          <ProgressRing value={dom / lessons.length} size={84} stroke={7} color={MODULE_LOOK[main].color} label={`${dom} de ${lessons.length} lecciones dominadas`}>
            <span className="mh-ring"><b>{dom}/{lessons.length}</b><span>dominadas</span></span>
          </ProgressRing>
        )}
      </div>
      {practice && lessons.length > 0
        ? <PracticeStream lessons={lessons} onExit={() => setPractice(false)} />
        : (
          <>
            <div className="mod-actions">
              <button className="mod-act" disabled={lessons.length === 0} onClick={() => setPractice(true)}>
                <span className="ma-ico" aria-hidden><Shuffle size={22} strokeWidth={2.2} /></span>
                <span><b>Práctica adaptativa</b><span className="muted small">Ejercicios de todas las lecciones del módulo; salen más los conceptos donde más fallas. Las pistas cuentan en tu estadística.</span></span>
              </button>
              <Link to="/problemas" className="mod-act">
                <span className="ma-ico alt" aria-hidden><Puzzle size={22} strokeWidth={2.2} /></span>
                <span><b>Problemas por tema</b><span className="muted small">Elige un tema y resuelve problemas a tu nivel, con su propia puntuación.</span></span>
              </Link>
            </div>
            {topics.some((t) => t.lesson) && (
              <section className="home-sec" aria-labelledby="mod-topics">
                <h2 id="mod-topics">Temas</h2>
                <div className="row topic-chips" style={{ gap: 6 }}>
                  {topics.filter((t) => t.lesson).map((t) => (
                    <Link key={t.name} to={`/leccion/${t.lesson!.id}`} className="chip" title={t.lesson!.title}>{t.name}</Link>
                  ))}
                </div>
              </section>
            )}
            <section className="home-sec" aria-labelledby="mod-lessons">
              <h2 id="mod-lessons">Lecciones</h2>
              {lessons.length === 0
                ? <p className="notice small">Las lecciones de este módulo están en preparación. Mientras tanto puedes trabajar estos temas jugando partidas guiadas, en el laboratorio de posiciones y revisando tus errores.</p>
                : <ol className="diagrams">{lessons.map((l) => <li key={l.id}><LessonCard lesson={l} num={`${l.level}.${LESSONS.filter((x) => x.level === l.level).indexOf(l) + 1}`} /></li>)}</ol>}
            </section>
            {pending.length > 0 && (
              <details className="soon">
                <summary>Próximamente: {pending.length} temas más de este módulo</summary>
                <p className="faint small">Temas planificados que todavía no tienen lección interactiva:</p>
                <div className="row" style={{ gap: 6 }}>{pending.map((t) => <span key={t} className="chip">{t}</span>)}</div>
              </details>
            )}
          </>
        )}
    </div>
  );
}

function PracticeStream({ lessons, onExit }: { lessons: Lesson[]; onExit: () => void }) {
  const p = useProgress();
  const pool = useMemo(() => {
    const items: { ex: Exercise; lesson: Lesson; concept: string; w: number }[] = [];
    for (const l of lessons) for (const s of l.steps) {
      const exs = s.kind === 'exercise' ? [s.exercise] : s.kind === 'assessment' ? s.exercises : [];
      for (const ex of exs) {
        const concept = ex.concept ?? l.concept;
        const c = p.concepts[concept];
        // Peso: conceptos débiles o nunca practicados aparecen más.
        const w = c ? 1 + (1 - c.mastery) * 3 + Math.min(p.errors.filter((e) => !e.resolved && e.concept === concept).length, 5) * 0.4 : 2;
        items.push({ ex, lesson: l, concept, w });
      }
    }
    return items;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lessons]);
  const pick = () => {
    const total = pool.reduce((s, i) => s + i.w, 0);
    let r = Math.random() * total;
    for (const i of pool) { r -= i.w; if (r <= 0) return i; }
    return pool[0];
  };
  const [cur, setCur] = useState(pick);
  const [n, setN] = useState(0);
  const [score, setScore] = useState({ ok: 0, total: 0 });
  const [done, setDone] = useState<ExerciseResult | null>(null);

  const next = () => {
    let nx = pick();
    for (let k = 0; k < 5 && nx.ex === cur.ex && pool.length > 1; k++) nx = pick();
    setCur(nx); setDone(null); setN((x) => x + 1);
  };

  return (
    <div>
      <div className="row between" style={{ marginBottom: 12 }}>
        <div className="row"><button className="btn ghost sm back" onClick={onExit}><ArrowLeft size={16} />Módulo</button><span className="chip">{conceptName(cur.concept)}</span></div>
        <span className="muted small">Aciertos: {score.ok}/{score.total}</span>
      </div>
      <ExerciseRunner key={n} exercise={cur.ex} mode="practica" concept={cur.concept}
        onComplete={(r) => { setDone(r); setScore((s) => ({ ok: s.ok + (r.correct && !r.revealed ? 1 : 0), total: s.total + 1 })); }} />
      <div className="row" style={{ marginTop: 12 }}>
        <button className={`btn ${done ? 'primary' : ''}`} onClick={next}>{done ? 'Siguiente ejercicio' : 'Saltar'}</button>
        <Link to={`/leccion/${cur.lesson.id}`} className="btn ghost">Ver la lección «{cur.lesson.title}»</Link>
      </div>
    </div>
  );
}
