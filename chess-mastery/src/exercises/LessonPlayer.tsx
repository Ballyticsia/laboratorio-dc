import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, ChevronsLeft } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Chess } from 'chess.js';
import Board, { type Arrow, type Mark } from '../board/Board';
import type { DemoMove, Lesson, Step } from '../curriculum/types';
import { PHASE_LABEL } from '../curriculum/types';
import ExerciseRunner, { type ExerciseResult } from './ExerciseRunner';
import { CoachBubble, Rich } from '../components/Coach';
import { formatSan, type Square } from '../chess/util';
import { useProgress, useSettings } from '../progress/store';
import { setLesson, addXp } from '../progress/learning';
import { lessonsById, nextLesson } from '../curriculum';
import { Link } from '../router';

export default function LessonPlayer({ lesson }: { lesson: Lesson }) {
  const p = useProgress();
  const saved = p.lessons[lesson.id];
  const [idx, setIdx] = useState(() => Math.min(saved?.step ?? 0, lesson.steps.length - 1));
  const [stepDone, setStepDone] = useState<Record<number, boolean>>({});
  const step = lesson.steps[idx];

  useEffect(() => {
    if (!saved) setLesson(lesson.id, { status: 'en-curso', step: 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lesson.id]);

  function go(i: number) {
    setIdx(i);
    if (!saved || saved.status === 'en-curso') setLesson(lesson.id, { step: i });
    // lleva la vista al paso (no al título), para que el tablero quepa entero
    const bar = document.querySelector('.lesson-steps');
    if (bar && typeof (bar as HTMLElement).scrollIntoView === 'function') {
      const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      (bar as HTMLElement).scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    }
  }

  const isExercise = step.kind === 'exercise' || step.kind === 'assessment';
  const canNext = !isExercise || stepDone[idx];
  const missing = lesson.requires?.filter((r) => !p.lessons[r] || p.lessons[r].status === 'en-curso') ?? [];

  return (
    <div className="lesson">
      <div className="page-head lesson-head">
        <div className="row"><Link to="/academia" className="btn ghost sm back"><ArrowLeft size={16} />Academia</Link><span className="faint small">Nivel {lesson.level}</span></div>
        <h1>{lesson.title}</h1>
        <p>{lesson.summary}</p>
        {missing.length > 0 && (
          <div className="notice warn small">Esta lección se apoya en: {missing.map((m) => lessonsById[m]?.title ?? m).join(', ')}. Puedes seguir, pero te recomiendo repasarlas antes.</div>
        )}
      </div>
      <div className="lesson-steps" role="tablist">
        {lesson.steps.map((s, i) => (
          <button key={i} className={i === idx ? 'cur' : i < idx || stepDone[i] ? 'done' : ''} onClick={() => go(i)} title={PHASE_LABEL[s.phase]} aria-label={PHASE_LABEL[s.phase]} />
        ))}
      </div>
      <div className="step-head">
        <h2>{step.title}</h2>
        <span className="faint small">{PHASE_LABEL[step.phase].replace(/^\d+ · /, '')} · paso {idx + 1} de {lesson.steps.length}</span>
      </div>
      <StepView key={`${lesson.id}-${idx}`} step={step} lesson={lesson} onDone={() => setStepDone((d) => ({ ...d, [idx]: true }))} />
      <div className="row" style={{ marginTop: 18 }}>
        <button className="btn" disabled={idx === 0} onClick={() => go(idx - 1)}><ArrowLeft size={16} />Anterior</button>
        <div className="spacer" />
        {idx < lesson.steps.length - 1 && (
          <button className="btn primary" disabled={!canNext} onClick={() => go(idx + 1)} title={canNext ? '' : 'Completa el ejercicio para continuar'}>
            Siguiente<ArrowRight size={16} />
          </button>
        )}
      </div>
      {!canNext && <p className="faint small" style={{ textAlign: 'right' }}>Resuelve el ejercicio (o pide la solución) para continuar.</p>}
    </div>
  );
}

function StepView({ step, lesson, onDone }: { step: Step; lesson: Lesson; onDone: () => void }) {
  switch (step.kind) {
    case 'explain': return <ExplainStep step={step} />;
    case 'demo': return <DemoStep step={step} />;
    case 'exercise': return <ExerciseRunner exercise={step.exercise} mode={step.phase} concept={lesson.concept} onComplete={onDone} />;
    case 'assessment': return <Assessment step={step} lesson={lesson} onDone={onDone} />;
  }
}

function ExplainStep({ step }: { step: Extract<Step, { kind: 'explain' }> }) {
  const body = (
    <div className="card">
      <Rich text={step.text} />
      {step.terms && (
        <div className="stack" style={{ marginTop: 10 }}>
          <span className="faint small">Vocabulario</span>
          {Object.entries(step.terms).map(([t, d]) => <div key={t} className="small"><strong>{t}</strong>: <span className="muted">{d}</span></div>)}
        </div>
      )}
    </div>
  );
  if (!step.fen) return <div style={{ maxWidth: 760 }}>{body}</div>;
  return (
    <div className="play-area">
      <Board fen={step.fen} orientation={step.orientation ?? 'w'} marks={step.marks} arrows={step.arrows} />
      <div className="side-panel">{body}</div>
    </div>
  );
}

export function DemoPlayer({ fen, moves, intro, baseMarks, baseArrows }: { fen: string; moves: DemoMove[]; intro: string; baseMarks?: Mark[]; baseArrows?: Arrow[] }) {
  const n = useSettings().notation;
  const [i, setI] = useState(0);
  const [auto, setAuto] = useState(false);
  const positions = useMemo(() => {
    const c = new Chess(fen);
    const out = [{ fen: c.fen(), last: null as null | { from: Square; to: Square } }];
    for (const m of moves) { const r = c.move(m.san); out.push({ fen: c.fen(), last: { from: r.from, to: r.to } }); }
    return out;
  }, [fen, moves]);
  useEffect(() => {
    if (!auto) return;
    if (i >= moves.length) { setAuto(false); return; }
    const t = setTimeout(() => setI((x) => x + 1), 2200);
    return () => clearTimeout(t);
  }, [auto, i, moves.length]);
  const cur = positions[i];
  const mv = i > 0 ? moves[i - 1] : null;
  return (
    <div className="play-area">
      <Board fen={cur.fen} orientation={fen.split(' ')[1] as 'w' | 'b'} lastMove={cur.last} marks={mv?.marks ?? (i === 0 ? baseMarks : undefined)} arrows={mv?.arrows ?? (i === 0 ? baseArrows : undefined)} />
      <div className="side-panel">
        <div className="card">
          <div className="row">
            <button className="btn sm" onClick={() => setI(0)} disabled={i === 0} aria-label="Inicio"><ChevronsLeft size={18} /></button>
            <button className="btn sm" onClick={() => setI(Math.max(0, i - 1))} disabled={i === 0} aria-label="Atrás"><ChevronLeft size={18} /></button>
            <button className="btn sm primary" onClick={() => setI(Math.min(moves.length, i + 1))} disabled={i >= moves.length}>Siguiente jugada<ChevronRight size={16} /></button>
            <button className="btn sm" onClick={() => { if (i >= moves.length) setI(0); setAuto(!auto); }}>{auto ? 'Pausa' : 'Reproducir'}</button>
          </div>
          <p className="faint small" style={{ marginTop: 8 }}>Jugada {i} de {moves.length}</p>
        </div>
        <CoachBubble msg={{ text: i === 0 ? intro : `**${formatSan(mv!.san, n)}** — ${mv!.text}`, tone: 'info' }} />
      </div>
    </div>
  );
}

function DemoStep({ step }: { step: Extract<Step, { kind: 'demo' }> }) {
  return <DemoPlayer fen={step.fen} moves={step.moves} intro={step.intro} baseMarks={step.marks} baseArrows={step.arrows} />;
}

function Assessment({ step, lesson, onDone }: { step: Extract<Step, { kind: 'assessment' }>; lesson: Lesson; onDone: () => void }) {
  const [i, setI] = useState(0);
  const [results, setResults] = useState<ExerciseResult[]>([]);
  const [started, setStarted] = useState(false);
  const total = step.exercises.length;
  const finished = results.length === total;
  const score = results.filter((r) => r.correct).length / total;
  const next = nextLesson(lesson.id);

  useEffect(() => {
    if (!finished) return;
    const passed = score >= step.pass;
    setLesson(lesson.id, { status: passed ? 'dominada' : 'completada', bestScore: Math.max(score, 0), attempts: 1 });
    if (passed) addXp(50);
    onDone();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished]);

  if (!started) return (
    <div className="card" style={{ maxWidth: 680 }}>
      <p>Evaluación final: {total} ejercicios <strong>sin pistas</strong>, en posiciones que no has visto. Necesitas acertar al menos el {Math.round(step.pass * 100)}% para considerar dominado el concepto.</p>
      <p className="muted small">No pasa nada si no lo logras: la academia te propondrá repasos específicos y podrás repetirla.</p>
      <button className="btn primary" onClick={() => setStarted(true)}>Empezar evaluación</button>
    </div>
  );
  if (finished) {
    const passed = score >= step.pass;
    return (
      <div className="card" style={{ maxWidth: 680 }}>
        <h3>{passed ? '¡Concepto dominado!' : 'Todavía no está dominado'}</h3>
        <p>Resultado: {results.filter((r) => r.correct).length} de {total} ({Math.round(score * 100)}%).</p>
        <p className="muted">{passed
          ? 'Has demostrado que reconoces la idea en posiciones nuevas. La repasaremos más adelante con repetición espaciada para que no se olvide.'
          : 'Repasa la explicación y los ejemplos, y vuelve a intentarlo. Los ejercicios fallados se han guardado en tu historial de errores.'}</p>
        <div className="row">
          <button className="btn" onClick={() => { setResults([]); setI(0); }}>Repetir evaluación</button>
          {passed && next && <Link to={`/leccion/${next.id}`} className="btn primary">Siguiente lección: {next.title}</Link>}
        </div>
      </div>
    );
  }
  return (
    <div>
      <p className="muted small">Ejercicio {i + 1} de {total}</p>
      <ExerciseRunner
        key={i}
        exercise={step.exercises[i]}
        mode="evaluacion"
        concept={lesson.concept}
        onComplete={(r) => { setResults((x) => [...x, r]); setTimeout(() => setI((k) => Math.min(k + 1, total - 1)), 1600); }}
      />
    </div>
  );
}
