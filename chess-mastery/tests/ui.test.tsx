/** Pruebas de integración de la interfaz: navegación, ejercicios y progreso. */
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import App from '../src/App';
import ExerciseRunner from '../src/exercises/ExerciseRunner';
import { __setState, defaultProgress, getProgress } from '../src/progress/store';

beforeEach(() => { __setState(defaultProgress()); window.location.hash = '#/'; });
afterEach(cleanup);

test('todas las secciones del menú se abren sin errores', () => {
  const routes = ['/', '/academia', '/profesor', '/jugar/guiado', '/tacticas', '/estrategia', '/medio-juego', '/finales', '/mate', '/visualizacion', '/laboratorio', '/aperturas', '/analisis', '/errores', '/desafios', '/configuracion', '/leccion/n3-horquilla', '/diagnostico'];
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
  expect(document.documentElement.dataset.theme).toBe('light');
  fireEvent.click(screen.getByText('Oscuro'));
  expect(document.documentElement.dataset.theme).toBe('dark');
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
