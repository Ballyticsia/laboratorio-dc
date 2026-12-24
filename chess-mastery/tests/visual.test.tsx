/** Identidad visual: colores por módulo, iconos de cada paso e iconos sobre el tablero. */
import { render, cleanup } from '@testing-library/react';
import Board from '../src/board/Board';
import LessonPlayer from '../src/exercises/LessonPlayer';
import { LESSONS, LEVELS, lessonsById } from '../src/curriculum';
import { MODULE_LOOK, PHASE_LOOK } from '../src/components/Visual';
import { attemptXp } from '../src/progress/learning';
import { __setState, defaultProgress } from '../src/progress/store';

beforeEach(() => __setState(defaultProgress()));
afterEach(cleanup);

test('cada módulo y cada paso de las lecciones tiene su color e icono', () => {
  for (const lv of LEVELS) expect(MODULE_LOOK[lv.module], lv.module).toBeTruthy();
  for (const l of LESSONS) for (const s of l.steps) expect(PHASE_LOOK[s.phase], `${l.id}: ${s.phase}`).toBeTruthy();
});

test('el tablero dibuja el icono de la jugada sobre su casilla', () => {
  const { container } = render(<Board fen="rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1" badges={[{ square: 'e4', kind: 'blunder' }, { square: 'h8', kind: 'ok' }]} />);
  const b = container.querySelectorAll('.sq-badge');
  expect(b).toHaveLength(2);
  expect(b[0].getAttribute('aria-label')).toBe('Error grave en e4');
  expect(b[0].textContent).toBe('??');
  // en el borde del tablero el icono se mete dentro para no cortarse
  expect(b[1].parentElement?.className).toContain('edge-r');
  expect(b[1].parentElement?.className).toContain('edge-t');
});

test('la lección muestra la idea, las tres etapas y quién habla', () => {
  const { container, getByText } = render(<LessonPlayer lesson={lessonsById['n3-horquilla']} />);
  expect(getByText('La idea:')).toBeTruthy();
  expect([...container.querySelectorAll('.ls-name')].map((e) => e.textContent)).toEqual(['Entender', 'Practicar', 'Comprobar']);
  expect(container.querySelectorAll('.ls-dot')).toHaveLength(lessonsById['n3-horquilla'].steps.length);
  expect(getByText('Profesor')).toBeTruthy();
});

test('la experiencia que se anuncia es la que se suma', () => {
  expect(attemptXp(true, 0, 12)).toBe(12);
  expect(attemptXp(true, 2, 12)).toBe(8);
  expect(attemptXp(true, 5, 10)).toBe(4);
  expect(attemptXp(false, 0, 12)).toBe(2);
});
