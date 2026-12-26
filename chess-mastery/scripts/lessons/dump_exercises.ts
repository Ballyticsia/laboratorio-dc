/** Vuelca a JSON los ejercicios de jugada, los objetivos y las demostraciones de las lecciones (filtro opcional por id). */
import { LESSONS } from '../../src/curriculum';
const only = process.argv[2] ? new RegExp(process.argv[2]) : null;
const out: unknown[] = [];
for (const l of LESSONS) {
  if (only && !only.test(l.id)) continue;
  l.steps.forEach((s, i) => {
    if (s.kind === 'demo') out.push({ where: `${l.id}#${i}`, type: 'demo', fen: s.fen, moves: s.moves.map((m) => m.san) });
    const exs = s.kind === 'exercise' ? [s.exercise] : s.kind === 'assessment' ? s.exercises : [];
    exs.forEach((ex, j) => {
      if (ex.type === 'move' || ex.type === 'goal') out.push({ where: `${l.id}#${i}.${j}`, ...ex });
    });
  });
}
console.log(JSON.stringify(out));
