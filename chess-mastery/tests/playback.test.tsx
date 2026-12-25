import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import Playback, { DELAY } from '../src/components/Playback';
import { __setState, defaultProgress } from '../src/progress/store';

const SANS = ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6'];

function Harness({ keyAt }: { keyAt?: number }) {
  const [view, setView] = useState(0);
  return (
    <div>
      <span data-testid="view">{view}</span>
      <button onClick={() => setView(6)}>ir a la 6</button>
      <Playback view={view} max={SANS.length} onGo={setView} sanAt={(i) => SANS[i - 1]} keyMoment={keyAt ? (i) => (i === keyAt ? 'un error' : null) : undefined} />
    </div>
  );
}

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
  const p = defaultProgress();
  p.settings.sound = false;
  __setState(p);
});
afterEach(() => { cleanup(); vi.useRealTimers(); });

const view = () => Number(screen.getByTestId('view').textContent);
const tick = async (ms: number) => { await act(async () => { vi.advanceTimersByTime(ms); }); };
/** Cada paso programa el siguiente al volver a pintar, así que se avanza de a un intervalo. */
const steps = async (k: number, ms = DELAY.normal + 10) => { for (let i = 0; i < k; i++) await tick(ms); };

test('reproducir avanza una jugada cada cierto tiempo y pausar la detiene', async () => {
  render(<Harness />);
  fireEvent.click(screen.getByRole('button', { name: /Reproducir/ }));
  await tick(DELAY.normal + 10);
  expect(view()).toBe(1);
  await tick(DELAY.normal + 10);
  expect(view()).toBe(2);
  fireEvent.click(screen.getByRole('button', { name: /Pausa/ }));
  await steps(3);
  expect(view()).toBe(2);
  expect(screen.getByRole('button', { name: /Seguir/ })).toBeTruthy();
});

test('la velocidad cambia el tiempo entre jugadas y se recuerda', async () => {
  render(<Harness />);
  fireEvent.click(screen.getByRole('radio', { name: 'Rápido' }));
  fireEvent.click(screen.getByRole('button', { name: /Reproducir/ }));
  await tick(DELAY.rapido + 10);
  expect(view()).toBe(1);
  expect(JSON.parse(localStorage.getItem('cm-playback')!).speed).toBe('rapido');
});

test('se detiene en un momento clave y avisa por qué', async () => {
  render(<Harness keyAt={3} />);
  fireEvent.click(screen.getByRole('button', { name: /Reproducir/ }));
  await steps(3);
  expect(view()).toBe(3);
  expect(screen.getByRole('status').textContent).toMatch(/Momento clave: un error/);
  await steps(3);
  expect(view()).toBe(3); // sigue parada
  fireEvent.click(screen.getByRole('button', { name: /Seguir/ }));
  await tick(DELAY.normal + 10);
  expect(view()).toBe(4);
});

test('si quien mira cambia de jugada, la reproducción se detiene; al final se puede ver otra vez', async () => {
  render(<Harness />);
  fireEvent.click(screen.getByRole('button', { name: /Reproducir/ }));
  await tick(DELAY.normal + 10);
  fireEvent.click(screen.getByText('ir a la 6'));
  await steps(3);
  expect(view()).toBe(6);
  fireEvent.click(screen.getByRole('button', { name: /Seguir/ }));
  await steps(2);
  expect(view()).toBe(8);
  await steps(2);
  expect(screen.getByRole('button', { name: /Ver otra vez/ })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: /Ver otra vez/ }));
  expect(view()).toBe(0);
  await tick(DELAY.normal + 10);
  expect(view()).toBe(1);
});

test('el espacio reproduce y pausa cuando no hay nada enfocado', async () => {
  render(<Harness />);
  fireEvent.keyDown(document.body, { code: 'Space', key: ' ' });
  await tick(DELAY.normal + 10);
  expect(view()).toBe(1);
  fireEvent.keyDown(document.body, { code: 'Space', key: ' ' });
  await steps(2);
  expect(view()).toBe(1);
  fireEvent.keyDown(document.body, { key: 'ArrowRight' });
  expect(view()).toBe(2);
});
