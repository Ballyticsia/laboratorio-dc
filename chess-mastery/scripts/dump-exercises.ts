/** Exporta a JSON los ejercicios de jugada del currículo (lo usa validate-engine.mjs). */
import { writeFileSync } from 'node:fs';
import { LESSONS } from '../src/curriculum';
import type { MoveExercise } from '../src/curriculum/types';

const out: Array<{ id: string; fen: string; solutions: string[]; verify?: string; acceptWithinCp?: number }> = [];
for (const l of LESSONS) for (const [i, s] of l.steps.entries()) {
  const exs = s.kind === 'exercise' ? [s.exercise] : s.kind === 'assessment' ? s.exercises : [];
  for (const ex of exs) {
    if (ex.type !== 'move') continue;
    const e = ex as MoveExercise;
    out.push({ id: `${l.id}#${i}`, fen: e.fen, solutions: e.solutions, verify: e.verify, acceptWithinCp: e.acceptWithinCp });
  }
}
writeFileSync(process.argv[2] ?? 'exercises.json', JSON.stringify(out, null, 1));
console.log(`${out.length} ejercicios exportados.`);
