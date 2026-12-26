import { describe, expect, it } from 'vitest';
import { lessonsById } from '../src/curriculum';
import { MODULE_META } from '../src/pages/ModulePage';

describe('temas de cada módulo', () => {
  it('cada tema nombra solo lecciones que existen', () => {
    for (const [page, meta] of Object.entries(MODULE_META)) {
      for (const [name, ids] of meta.topics) {
        expect(ids.length, `${page}: ${name}`).toBeGreaterThan(0);
        for (const id of ids) expect(lessonsById[id], `${page}: ${name} → ${id}`).toBeDefined();
      }
    }
  });

  it('ningún tema queda sin lección', () => {
    const pending = Object.values(MODULE_META).flatMap((m) => m.topics.filter(([, ids]) => !ids.some((id) => lessonsById[id])).map(([n]) => n));
    expect(pending).toEqual([]);
  });
});
