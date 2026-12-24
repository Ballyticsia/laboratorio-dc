import { ArrowLeft, Check, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import ExerciseRunner, { type ExerciseResult } from '../exercises/ExerciseRunner';
import type { Exercise, GoalExercise } from '../curriculum/types';
import { LEVELS, lessonsOfLevel, conceptName } from '../curriculum';
import { reviewQueue } from '../progress/stats';
import { useProgress } from '../progress/store';
import { addXp } from '../progress/learning';
import { Link } from '../router';

/** Desafíos con objetivo concreto contra el motor. */
export const GOAL_CHALLENGES: (GoalExercise & { id: string; title: string })[] = [
  {
    id: 'kq-k', title: 'Mate con dama y rey', type: 'goal', fen: '8/8/8/4k3/8/8/8/4K2Q w - - 0 1', goal: 'mate', maxMoves: 16, level: 10, concept: 'mate-dama',
    prompt: 'Da jaque mate con dama y rey.',
    hints: ['Usa la dama para encerrar al rey en un rectángulo cada vez más pequeño, a un salto de caballo de él.', 'Cuando el rey esté en el borde, acerca tu rey: la dama sola no puede dar mate.', 'Cuidado con el ahogado: deja siempre al menos una casilla libre al rey rival hasta el golpe final.'],
    explanation: 'Técnica: la dama reduce la caja, el rey se acerca y el mate llega en el borde.',
  },
  {
    id: 'kr-k', title: 'Mate con torre y rey', type: 'goal', fen: '8/8/8/3k4/8/8/8/R3K3 w - - 0 1', goal: 'mate', maxMoves: 20, level: 10, concept: 'mate-torre',
    prompt: 'Da jaque mate con torre y rey.',
    hints: ['La torre corta al rey en una fila o columna: nunca la cruces hacia el rey rival.', 'Lleva tu rey frente al rival (oposición) y da jaque con la torre para empujarlo un paso.', 'Si los reyes no están en oposición, haz una jugada de espera con la torre.'],
    explanation: 'Técnica de la caja: torre corta, rey en oposición, jaque y el rey rival retrocede.',
  },
  {
    id: 'escalera', title: 'Mate de la escalera', type: 'goal', fen: '8/8/3k4/8/8/8/1K6/R6R w - - 0 1', goal: 'mate', maxMoves: 8, level: 10, concept: 'mate-escalera',
    prompt: 'Da mate con las dos torres (sin necesidad del rey).',
    hints: ['Una torre corta una fila y la otra da jaque en la siguiente.', 'Alterna: cada torre avanza una fila por turno, como una escalera.', 'Si el rey se acerca a una torre, llévala al otro extremo del tablero.'],
    explanation: 'Las torres se turnan para cortar filas hasta llegar al borde.',
  },
  {
    id: 'promocion', title: 'Corona el peón', type: 'goal', fen: '8/8/4k3/8/4K3/8/4P3/8 w - - 0 1', goal: 'promote', maxMoves: 20, level: 10, concept: 'fin-oposicion',
    prompt: 'Lleva el peón a coronar contra la mejor defensa.',
    hints: ['Ahora los reyes están en oposición y te toca a ti: una jugada de peón cede el turno al rival.', 'El rey debe ir DELANTE del peón, no detrás.', 'Con el rey en la sexta fila delante del peón, la coronación es segura.'],
    explanation: 'Rey delante del peón y oposición: así se ganan los finales de rey y peón.',
  },
  {
    id: 'cuadrado', title: 'Peón pasado contra el rey', type: 'goal', fen: '8/8/8/1P6/8/8/6k1/K7 w - - 0 1', goal: 'promote', maxMoves: 6, level: 10, concept: 'fin-cuadrado',
    prompt: 'Corona el peón: ¿puede el rey negro alcanzarlo?',
    hints: ['Regla del cuadrado: dibuja un cuadrado desde el peón hasta la casilla de coronación.', 'Si el rey rival no puede entrar en el cuadrado, el peón corona solo.'],
    explanation: 'El rey negro está fuera del cuadrado: el peón corona sin ayuda.',
  },
  {
    id: 'ganar-material', title: 'Castiga el error', type: 'goal', fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4', goal: 'mate', maxMoves: 1, level: 1, concept: 'mate-patrones',
    prompt: 'Las negras acaban de jugar …Cf6?? Castiga el error.',
    hints: ['¿Qué casilla defiende solo el rey negro?', 'La dama y el alfil apuntan juntos a f7.'],
    explanation: 'Dxf7# es el mate del pastor: f7 solo estaba defendido por el rey.',
  },
  {
    id: 'sobrevivir', title: 'Defiende y sobrevive', type: 'goal', fen: 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 6 5', goal: 'survive', maxMoves: 12, level: 6, concept: 'pensar-jugada-segura',
    prompt: 'Juega 12 jugadas sin perder la partida ni quedar con desventaja decisiva.',
    hints: ['Enroca pronto.', 'Antes de cada jugada, revisa qué piezas tuyas quedan sin defensa.'],
    explanation: 'Jugar seguro es la base: desarrollo, enroque y revisar amenazas.',
  },
];

type View = { kind: 'menu' } | { kind: 'review' } | { kind: 'goal'; id: string } | { kind: 'exam'; level: number };

export default function ChallengesPage() {
  const p = useProgress();
  const [view, setView] = useState<View>({ kind: 'menu' });
  const queue = useMemo(() => reviewQueue(p, 8), [view.kind === 'review']);
  if (view.kind === 'review') return <Session title="Repaso del día" items={queue.map((q) => ({ ex: q.ex, concept: q.concept, note: q.why }))} mode="practica" onExit={() => setView({ kind: 'menu' })} />;
  if (view.kind === 'goal') {
    const g = GOAL_CHALLENGES.find((x) => x.id === view.id)!;
    return <Session title={g.title} items={[{ ex: g, concept: g.concept ?? 'desafio' }]} mode="independiente" onExit={() => setView({ kind: 'menu' })} />;
  }
  if (view.kind === 'exam') {
    const items = lessonsOfLevel(view.level).flatMap((l) => l.steps.flatMap((s) => (s.kind === 'assessment' ? s.exercises.map((ex) => ({ ex, concept: ex.concept ?? l.concept })) : [])));
    const pick = items.sort(() => Math.random() - 0.5).slice(0, 10);
    return <Session title={`Examen del nivel ${view.level}`} items={pick} mode="evaluacion" exam onExit={() => setView({ kind: 'menu' })} />;
  }

  const levelsWithExam = LEVELS.filter((lv) => lessonsOfLevel(lv.level).length > 0);
  return (
    <div>
      <div className="page-head"><h1>Evaluaciones y desafíos</h1><p>Comprueba lo que de verdad dominas: repasos espaciados, desafíos con objetivo contra el motor y exámenes de nivel sin pistas.</p></div>
      <div className="grid cols-2">
        <div className="card">
          <h3>Repaso del día</h3>
          <p className="muted small">{queue.length ? `${queue.length} ejercicios de conceptos que toca repasar o donde fallas a menudo.` : 'No hay repasos pendientes. Completa lecciones para que aparezcan aquí en el momento justo (repetición espaciada).'}</p>
          <button className="btn primary" disabled={!queue.length} onClick={() => setView({ kind: 'review' })}>Empezar repaso</button>
        </div>
        <div className="card">
          <h3>Diagnóstico</h3>
          <p className="muted small">{p.diagnostic ? `Hecho el ${new Date(p.diagnostic.date).toLocaleDateString('es')}. Puedes repetirlo para actualizar tus resultados.` : 'Mide lo que ya sabes del nivel 0 y salta lo que domines.'}</p>
          <Link to="/diagnostico" className="btn">{p.diagnostic ? 'Repetir diagnóstico' : 'Hacer diagnóstico'}</Link>
        </div>
        <div className="card">
          <h3>Desafíos con objetivo</h3>
          <p className="faint small">Juegas contra el motor con una meta concreta y un número limitado de jugadas.</p>
          <div className="stack" style={{ gap: 4 }}>
            {GOAL_CHALLENGES.map((g) => {
              const c = p.concepts[g.concept ?? ''];
              return (
                <button key={g.id} className="lesson-row" style={{ background: 'none', cursor: 'pointer', width: '100%', textAlign: 'left' }} onClick={() => setView({ kind: 'goal', id: g.id })}>
                  <span style={{ flex: 1 }}>{g.title}<span className="faint small" style={{ display: 'block' }}>{g.prompt}</span></span>
                  {c && c.correct > 0 && <span className="chip good">superado</span>}
                </button>
              );
            })}
          </div>
        </div>
        <div className="card">
          <h3>Exámenes de nivel</h3>
          <p className="faint small">10 preguntas de evaluación del nivel, sin pistas. Aprobado: 75%.</p>
          <div className="stack" style={{ gap: 4 }}>
            {levelsWithExam.map((lv) => (
              <button key={lv.level} className="lesson-row" style={{ background: 'none', cursor: 'pointer', width: '100%', textAlign: 'left' }} onClick={() => setView({ kind: 'exam', level: lv.level })}>
                <span style={{ flex: 1 }}>Nivel {lv.level} · {lv.title}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function Session({ title, items, mode, exam, onExit }: { title: string; items: { ex: Exercise; concept: string; note?: string }[]; mode: 'practica' | 'independiente' | 'evaluacion'; exam?: boolean; onExit: () => void }) {
  const [i, setI] = useState(0);
  const [results, setResults] = useState<ExerciseResult[]>([]);
  const [done, setDone] = useState(false);
  const finished = i >= items.length;
  const ok = results.filter((r) => r.correct && !r.revealed).length;
  if (!items.length) return <div className="empty"><p>No hay ejercicios disponibles.</p><button className="btn" onClick={onExit}>Volver</button></div>;
  if (finished) {
    const pass = ok / items.length >= 0.75;
    return (
      <div className="card" style={{ maxWidth: 560 }}>
        <h2>{title}: {ok}/{items.length}</h2>
        {exam && <p>{pass ? '¡Aprobado! Dominas los contenidos de este nivel.' : 'Aún no alcanzas el 75%. Repasa las lecciones de los conceptos que fallaste y vuelve a intentarlo.'}</p>}
        <ul className="small">{items.map((it, k) => <li key={k} className="result-row">{results[k]?.correct && !results[k]?.revealed ? <Check size={16} className="ok" aria-label="Bien" /> : <X size={16} className="ko" aria-label="Fallado" />}{conceptName(it.concept)}</li>)}</ul>
        <button className="btn primary" onClick={() => { if (exam && pass) addXp(80); onExit(); }}>Terminar</button>
      </div>
    );
  }
  const cur = items[i];
  return (
    <div>
      <div className="row between" style={{ marginBottom: 12 }}>
        <div className="row"><button className="btn ghost sm back" onClick={onExit}><ArrowLeft size={16} />Salir</button><strong>{title}</strong>{items.length > 1 && <span className="chip">{i + 1}/{items.length}</span>}</div>
        {cur.note && <span className="faint small">{cur.note}</span>}
      </div>
      <ExerciseRunner key={i} exercise={cur.ex} mode={mode} concept={cur.concept} onComplete={(r) => { setResults((x) => { const y = [...x]; y[i] = r; return y; }); setDone(true); }} />
      <div className="row" style={{ marginTop: 12 }}>
        <button className={`btn ${done ? 'primary' : ''}`} onClick={() => { if (!results[i]) setResults((x) => { const y = [...x]; y[i] = { correct: false, hints: 0, firstTry: false, revealed: true }; return y; }); setI(i + 1); setDone(false); }}>
          {done ? (i + 1 < items.length ? 'Siguiente' : 'Ver resultado') : 'Saltar'}
        </button>
      </div>
    </div>
  );
}
