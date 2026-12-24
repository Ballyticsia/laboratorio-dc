/** Pruebas de integración de la interfaz: navegación, ejercicios y progreso. */
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import App from '../src/App';
import ExerciseRunner from '../src/exercises/ExerciseRunner';
import { __setState, defaultProgress, getProgress } from '../src/progress/store';

beforeEach(() => { __setState(defaultProgress()); window.location.hash = '#/'; });
afterEach(cleanup);

test('todas las secciones del menú se abren sin errores', () => {
  const routes = ['/', '/academia', '/profesor', '/jugar/guiado', '/tacticas', '/estrategia', '/medio-juego', '/finales', '/mate', '/visualizacion', '/laboratorio', '/aperturas', '/analisis', '/errores', '/desafios', '/configuracion', '/leccion/n3-horquilla', '/diagnostico', '/practica'];
  for (const r of routes) {
    window.location.hash = '#' + r;
    const { unmount } = render(<App />);
    expect(document.querySelector('h1, h2'), r).not.toBeNull();
    unmount();
  }
});

test('un ejercicio de elección registra el intento y explica la respuesta', () => {
  const done = vi.fn();
  render(<ExerciseRunner mode="practica" concept="prueba" onComplete={done} exercise={{
    type: 'choice', prompt: '¿Cuánto vale una torre?',
    options: [{ text: 'Cinco', correct: true, why: 'Valor clásico.' }, { text: 'Tres', correct: false, why: 'Eso vale un caballo.' }],
  }} />);
  fireEvent.click(screen.getByText('Tres'));
  expect(screen.getByText(/Eso vale un caballo/)).toBeTruthy();
  fireEvent.click(screen.getByText('Cinco'));
  expect(done).toHaveBeenCalled();
  expect(getProgress().concepts.prueba.attempts).toBe(1);
});

test('el tema claro/oscuro se aplica desde la configuración', () => {
  window.location.hash = '#/configuracion';
  render(<App />);
  fireEvent.click(screen.getByText('Claro'));
  expect(document.documentElement.dataset.ui).toBe('light');
  fireEvent.click(screen.getByText('Oscuro'));
  expect(document.documentElement.dataset.ui).toBe('dark');
  // «Automático» sigue el tema que fija claude.ai en la raíz
  document.documentElement.dataset.theme = 'light';
  fireEvent.click(screen.getByText('Automático'));
  expect(document.documentElement.dataset.ui).toBe('light');
  delete document.documentElement.dataset.theme;
});

test('Vega saluda, juega una jugada dictada y la comenta', async () => {
  window.location.hash = '#/jugar/guiado';
  render(<App />);
  fireEvent.click(screen.getByText('Empezar partida'));
  expect(await screen.findByText(/Soy Vega/)).toBeTruthy();
  const box = screen.getByLabelText('Mensaje para Vega');
  fireEvent.change(box, { target: { value: 'juega e4' } });
  fireEvent.submit(box.closest('form')!);
  // la jugada entra en la lista de jugadas, el rival responde y Vega comenta con hechos del motor
  await waitFor(() => expect(screen.getAllByText('e4').length).toBeGreaterThan(0), { timeout: 20000 });
  await waitFor(() => expect(document.querySelectorAll('.vega-msg').length).toBeGreaterThan(1), { timeout: 20000 });
}, 40000);

test('reiniciar el progreso pide confirmación dentro de la página y conserva los ajustes', () => {
  const p = defaultProgress();
  p.xp = 250;
  p.settings.accent = 'verde';
  __setState(p);
  window.location.hash = '#/configuracion';
  render(<App />);
  fireEvent.click(screen.getByText('Reiniciar progreso…'));
  expect(getProgress().xp).toBe(250); // todavía no se borró nada
  fireEvent.click(screen.getByText('Sí, borrar mi progreso'));
  expect(getProgress().xp).toBe(0);
  expect(getProgress().settings.accent).toBe('verde');
  expect(document.documentElement.dataset.accent).toBe('verde');
});

test('la práctica rápida arranca una sesión con reloj', () => {
  window.location.hash = '#/practica';
  render(<App />);
  fireEvent.click(screen.getByText('5 min'));
  expect(screen.getByRole('timer')).toBeTruthy();
  expect(screen.getByText(/^1\//)).toBeTruthy();
});

test('una partida guardada con una jugada imposible se abre sin romper la pantalla', () => {
  const p = defaultProgress();
  p.current = { id: 'x1', startFen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', sans: ['e4', 'e4'], me: 'w', level: 2, mode: 'guiado', tc: '5+3', clock: { w: 200_000, b: 250_000 }, savedAt: '2026-12-01' };
  __setState(p);
  window.location.hash = '#/';
  const { unmount } = render(<App />);
  expect(screen.getByText(/1 jugada ·/)).toBeTruthy(); // el inicio ofrece la parte válida
  unmount();
  window.location.hash = '#/jugar/guiado';
  render(<App />);
  fireEvent.click(screen.getByText('Continuar'));
  expect(document.querySelector('[data-square="e4"]')).not.toBeNull();
  expect(screen.getAllByText('e4')).toHaveLength(1); // solo la parte válida
  expect(screen.queryByText('Algo falló en esta pantalla')).toBeNull();
  expect(screen.getByLabelText('Tiempo de blancas').textContent).toBe('3:20'); // el reloj guardado se recupera
});
