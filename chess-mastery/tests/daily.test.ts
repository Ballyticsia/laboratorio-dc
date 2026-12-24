import { describe, expect, test } from 'vitest';
import { dailyExercise } from '../src/progress/daily';
import { defaultProgress, today } from '../src/progress/store';
import { LESSONS } from '../src/curriculum';

describe('ejercicio del día', () => {
  test('es un ejercicio real de las lecciones, con tablero, y el mismo todo el día', () => {
    const p = defaultProgress();
    const a = dailyExercise(p, '2026-12-24');
    const b = dailyExercise(p, '2026-12-24');
    expect(a).not.toBeNull();
    expect(a!.key).toBe(b!.key);
    expect(['move', 'squares']).toContain(a!.ex.type);
    expect(LESSONS.some((l) => l.id === a!.lesson.id)).toBe(true);
    // sin lecciones empezadas sale de los fundamentos
    expect(a!.lesson.level).toBe(0);
  });

  test('sale de tus lecciones empezadas', () => {
    const p = defaultProgress();
    const l = LESSONS.find((x) => x.level === 3)!;
    p.lessons[l.id] = { status: 'en-curso', step: 0, updatedAt: '' } as never;
    for (const d of ['2026-12-20', '2026-12-24']) expect(dailyExercise(p, d)!.lesson.id).toBe(l.id);
  });

  test('si ya lo hiciste hoy, se mantiene ese ejercicio', () => {
    const p = defaultProgress();
    const first = dailyExercise(p)!;
    p.daily = { ...p.daily, date: today(), puzzle: { key: first.key, ok: true } };
    const l = LESSONS.find((x) => x.level === 3)!;
    p.lessons[l.id] = { status: 'en-curso', step: 0, updatedAt: '' } as never;
    expect(dailyExercise(p)!.key).toBe(first.key);
  });

  test('la fecha de hoy es la local, no la de UTC', () => {
    const d = new Date();
    expect(today()).toBe(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
  });
});
