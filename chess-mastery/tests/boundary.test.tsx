/** Si una pantalla falla se muestra un aviso con salida, no una página en blanco. */
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import ErrorBoundary from '../src/components/ErrorBoundary';

afterEach(cleanup);

function Boom({ on }: { on: boolean }) { if (on) throw new Error('fallo de prueba'); return <p>pantalla bien</p>; }

test('muestra un aviso y se recupera al cambiar de pantalla', () => {
  const err = vi.spyOn(console, 'error').mockImplementation(() => {});
  const { rerender } = render(<ErrorBoundary resetKey="/jugar/guiado"><Boom on /></ErrorBoundary>);
  expect(screen.getByRole('alert').textContent).toMatch(/Algo falló en esta pantalla/);
  expect(screen.getByText('Descartar la partida a medias')).toBeTruthy();
  rerender(<ErrorBoundary resetKey="/academia"><Boom on={false} /></ErrorBoundary>);
  expect(screen.getByText('pantalla bien')).toBeTruthy();
  fireEvent.click(document.body);
  err.mockRestore();
});
