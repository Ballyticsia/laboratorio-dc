/** El Inicio: la racha cuenta cualquier actividad y se corta si pasa un día sin entrenar; tarjetas de progreso, última partida y medallas. */
import { render, screen, cleanup } from '@testing-library/react';
import App from '../src/App';
import { __setState, defaultProgress, getProgress, today, update, type Progress } from '../src/progress/store';
import { addDays, currentStreak, markActive } from '../src/progress/learning';
import { applyPuzzle } from '../src/progress/puzzles';
import { rushPool, saveRush } from '../src/progress/rush';

beforeEach(() => { __setState(defaultProgress()); window.location.hash = '#/'; });
afterEach(cleanup);

const t = today();

test('la racha sube un día por día seguido, y se corta si pasa un día entero sin entrenar', () => {
  const p: Progress = defaultProgress();
  p.daily = { date: addDays(t, -1), done: 3, streak: 4, lastActive: addDays(t, -1) };
  expect(currentStreak(p)).toBe(4); // entrenó ayer: la racha sigue viva hasta que termine hoy
  markActive(p, 10);
  expect(p.daily.streak).toBe(5);
  expect(p.history.find((h) => h.date === t)?.xp).toBe(10);
  markActive(p, 5); // dos veces el mismo día no suma dos
  expect(p.daily.streak).toBe(5);
  const old: Progress = defaultProgress();
  old.daily = { date: addDays(t, -5), done: 0, streak: 9, lastActive: addDays(t, -3) };
  expect(currentStreak(old)).toBe(0); // el número guardado ya no vale
  markActive(old);
  expect(old.daily.streak).toBe(1);
});

test('los problemas, la contrarreloj y las partidas también cuentan para la racha', () => {
  const it = rushPool().flat()[0];
  const a: Progress = defaultProgress();
  applyPuzzle(a, it, true);
  expect(a.daily.lastActive).toBe(t);
  const b: Progress = defaultProgress();
  saveRush(b, '3', 4, 6);
  expect(b.daily.lastActive).toBe(t);
  const c: Progress = defaultProgress();
  saveRush(c, '3', 0, 0); // abrir y salir sin intentar nada no cuenta
  expect(c.daily.lastActive).toBe('');
});

test('el Inicio muestra la racha de la semana, el progreso, la última partida y las medallas', () => {
  update((p) => {
    p.daily = { date: addDays(t, -1), done: 0, streak: 2, lastActive: addDays(t, -1) };
    p.history = [{ date: addDays(t, -2), xp: 40, solved: 4, correct: 3 }, { date: addDays(t, -1), xp: 90, solved: 8, correct: 7 }];
    p.achievements = ['primer_paso'];
    p.games = [{ id: 'g1', date: new Date().toISOString(), pgn: '', startFen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', sans: ['e4', 'e5'], playerColor: 'w', mode: 'independiente', level: 3, result: '1-0', reason: 'abandono', accuracy: 77, analyzed: true }];
  });
  render(<App />);
  expect(screen.getByText('días seguidos')).toBeTruthy();
  expect(screen.getByText(/Entrena hoy para llegar a 3 días/)).toBeTruthy();
  expect(document.querySelectorAll('.hm-week li').length).toBe(7);
  expect(document.querySelector('.hm-week li.today')).not.toBeNull();
  // tarjetas de progreso
  expect(screen.getByText('Puntuación en partidas')).toBeTruthy();
  expect(screen.getByText('Puntuación en problemas')).toBeTruthy();
  // última partida con su resultado y el enlace a la revisión
  expect(screen.getByText('Ganaste')).toBeTruthy();
  expect(screen.getByText('77%')).toBeTruthy();
  expect(screen.getByRole('link', { name: /Ver la revisión/ }).getAttribute('href')).toBe('#/analisis/g1');
  // calendario: los días de entrenamiento salen pintados
  expect(screen.getByText(/Entrenaste 2 días de los últimos/)).toBeTruthy();
  // medallas: 15, una conseguida
  expect(document.querySelectorAll('.hm-badges li').length).toBe(15);
  expect(document.querySelectorAll('.hm-badges li.got').length).toBe(1);
  expect(screen.getByText(/1 de 15 conseguidas/)).toBeTruthy();
});

test('sin partidas, la tarjeta invita a jugar la primera', () => {
  render(<App />);
  expect(screen.getByText('Aún no hay partidas')).toBeTruthy();
  expect(getProgress().games.length).toBe(0);
});
