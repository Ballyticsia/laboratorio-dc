import { LESSONS } from '../src/curriculum';
import { resolveSquares } from '../src/exercises/resolve';
test.skipIf(!process.env.PRINT)('imprime respuestas calculadas', () => {
  for (const l of LESSONS) l.steps.forEach((s, i) => {
    const exs = s.kind === 'exercise' ? [s.exercise] : s.kind === 'assessment' ? s.exercises : [];
    exs.forEach((e) => { if (e.type === 'squares') console.log(`${l.id}#${i} | ${e.prompt.slice(0, 70)} => ${resolveSquares(e).join(',')}`); });
  });
});
