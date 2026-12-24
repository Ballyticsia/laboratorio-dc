import { ArrowLeft } from 'lucide-react';
import { useMemo, useState } from 'react';
import { LESSONS, conceptName } from '../curriculum';
import type { Exercise, Lesson, ModuleId } from '../curriculum/types';
import ExerciseRunner, { type ExerciseResult } from '../exercises/ExerciseRunner';
import { useProgress } from '../progress/store';
import { Link } from '../router';

type PageModule = 'tacticas' | 'estrategia' | 'medio' | 'finales' | 'mate' | 'pensar';

const META: Record<PageModule, { title: string; intro: string; modules: ModuleId[]; topics: string[] }> = {
  pensar: {
    title: 'Pensar antes de mover', modules: ['pensar'],
    intro: 'La rutina mental que ordena cada decisión: qué cambió, qué amenaza el rival, qué piezas están sueltas, qué jugadas candidatas tengo y si mi jugada es segura.',
    topics: ['Observar la jugada del rival', 'Piezas desprotegidas', 'Control de casillas', 'Jugada segura', 'Jugadas candidatas', 'Intenciones del rival'],
  },
  tacticas: {
    title: 'Entrenamiento táctico', modules: ['tacticas'],
    intro: 'Golpes tácticos que ganan material o dan mate. Primero aprendes a reconocer el patrón; después lo encuentras solo en posiciones nuevas.',
    topics: ['Ataque doble', 'Horquilla', 'Clavada', 'Enfilada', 'Ataque y jaque descubierto', 'Jaque doble', 'Desviación', 'Atracción', 'Eliminación del defensor', 'Sobrecarga', 'Interferencia', 'Jugadas intermedias', 'Piezas atrapadas'],
  },
  estrategia: {
    title: 'Entrenamiento estratégico', modules: ['estrategia'],
    intro: 'Cuando no hay táctica, hay que hacer un plan: mejorar la peor pieza, ocupar columnas abiertas, crear debilidades y decidir cuándo cambiar piezas.',
    topics: ['Actividad de las piezas', 'Columnas abiertas', 'Casillas fuertes y puestos avanzados', 'Estructuras de peones', 'Alfil bueno y malo', 'Cuándo cambiar piezas', 'Ventaja de espacio'],
  },
  medio: {
    title: 'Medio juego', modules: ['estrategia', 'avanzado'],
    intro: 'El medio juego combina plan y cálculo: ataque al rey, juego en el flanco, coordinación de piezas y transición al final.',
    topics: ['Ataque al rey enrocado', 'Coordinación de piezas', 'Juego de minorías', 'Rupturas de peones', 'Transición al final'],
  },
  finales: {
    title: 'Finales', modules: ['finales'],
    intro: 'Con poco material cada tiempo cuenta. Aprende la oposición, la regla del cuadrado, los finales de torre esenciales y a convertir la ventaja.',
    topics: ['Oposición', 'Regla del cuadrado', 'Peones pasados', 'Zugzwang y triangulación', 'Lucena', 'Philidor', 'Finales de torres', 'Piezas menores'],
  },
  mate: {
    title: 'Academia de jaque mate', modules: ['mate'],
    intro: 'Dar mate es quitarle al rey todas las casillas. Aquí aprendes a ver las casillas de escape, a construir redes de mate y los mates básicos con dama y con torre.',
    topics: ['Casillas de escape', 'Mate del pasillo', 'Mate de la escalera', 'Dama y rey contra rey', 'Torre y rey contra rey', 'Mate del pastor y su defensa', 'Mate árabe', 'Mate de Anastasia', 'Mate de Boden', 'Mate asfixiado', 'Mate en 1, 2 y 3'],
  },
};

const STATUS = { 'en-curso': 'en curso', completada: 'repasar', dominada: 'dominada' } as const;

export default function ModulePage({ module }: { module: PageModule }) {
  const meta = META[module];
  const p = useProgress();
  const lessons = LESSONS.filter((l) => meta.modules.includes(l.module));
  const [practice, setPractice] = useState(false);

  // Temas que aún no tienen lección propia (se muestran como "en preparación").
  const covered = new Set(lessons.map((l) => l.title.toLowerCase()));
  const pending = meta.topics.filter((t) => ![...covered].some((c) => c.includes(t.toLowerCase().split(' ')[0])));

  return (
    <div>
      <div className="page-head"><h1>{meta.title}</h1><p>{meta.intro}</p></div>
      {practice && lessons.length > 0
        ? <PracticeStream lessons={lessons} onExit={() => setPractice(false)} />
        : (
          <div className="grid cols-2">
            <div className="card">
              <h3>Lecciones</h3>
              {lessons.length === 0 && <p className="notice small">Las lecciones de este módulo están en preparación. Mientras tanto puedes trabajar estos temas jugando partidas guiadas, en el laboratorio de posiciones y revisando tus errores.</p>}
              <div className="stack" style={{ gap: 2 }}>
                {lessons.map((l) => {
                  const st = p.lessons[l.id]?.status;
                  return (
                    <Link key={l.id} to={`/leccion/${l.id}`} className="lesson-row">
                      <span className={`lesson-dot ${st ?? ''}`} />
                      <span style={{ flex: 1 }}>{l.title}<span className="faint small" style={{ display: 'block' }}>{l.summary}</span></span>
                      {st && <span className={`chip ${st === 'dominada' ? 'good' : st === 'completada' ? 'warn' : ''}`}>{STATUS[st]}</span>}
                    </Link>
                  );
                })}
              </div>
            </div>
            <div className="stack">
              <div className="card">
                <h3>Práctica adaptativa</h3>
                <p className="muted small">Ejercicios de todas las lecciones del módulo, priorizando los conceptos donde más fallas. Sin pasos guiados: tú decides; las pistas existen pero cuentan en tu estadística de dependencia.</p>
                <button className="btn primary" disabled={lessons.length === 0} onClick={() => setPractice(true)}>Empezar práctica</button>
              </div>
              {pending.length > 0 && (
                <div className="card">
                  <h3>Temas del módulo</h3>
                  <p className="faint small">Temas planificados que todavía no tienen lección interactiva:</p>
                  <div className="row" style={{ gap: 6 }}>{pending.map((t) => <span key={t} className="chip">{t} · en preparación</span>)}</div>
                </div>
              )}
            </div>
          </div>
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
