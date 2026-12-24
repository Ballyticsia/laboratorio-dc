import { CircleCheckBig } from 'lucide-react';
import type { Lesson } from '../curriculum/types';
import { exerciseCount, lessonDiagram } from '../curriculum/diagram';
import MiniBoard from '../board/MiniBoard';
import { useProgress } from '../progress/store';
import { Link } from '../router';
import { modStyle } from './Visual';

const STATUS: Record<string, [string, string]> = {
  dominada: ['Dominada', 'good'],
  completada: ['Completada · falta dominarla', 'warn'],
  'en-curso': ['En curso', 'accent'],
};

/** Tarjeta de una lección: su diagrama, título, resumen y estado. */
export default function LessonCard({ lesson, num, next, known }: { lesson: Lesson; num: string; next?: boolean; known?: boolean }) {
  const st = useProgress().lessons[lesson.id]?.status;
  const d = lessonDiagram(lesson);
  const status = st ? STATUS[st] : next ? ['Empieza por aquí', 'accent'] : known ? ['Ya lo sabes, según tu diagnóstico', 'good'] : null;
  return (
    <Link to={`/leccion/${lesson.id}`} className={`dg ${st ?? ''} ${next ? 'next' : ''}`} style={modStyle(lesson.module)}>
      <span className="dg-board">
        {d && <MiniBoard fen={d.fen} marks={d.marks} arrows={d.arrows} orientation={d.orientation} label={`Diagrama de la lección ${num}: ${lesson.title}`} />}
        {st === 'dominada' && <span className="dg-badge" aria-hidden><CircleCheckBig size={18} strokeWidth={2.2} /></span>}
      </span>
      <span className="dg-cap"><span className="dg-i">{num}</span> {lesson.title}</span>
      <span className="dg-sum">{lesson.summary}</span>
      <span className="dg-meta">{lesson.steps.length} pasos · {exerciseCount(lesson)} ejercicios{status && <> · <span className={`dg-st ${status[1]}`}>{status[0]}</span></>}</span>
    </Link>
  );
}
