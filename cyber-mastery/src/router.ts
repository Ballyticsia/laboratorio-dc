// Enrutador mínimo basado en el hash de la URL (#/ruta?param=valor). Funciona sin configuración de servidor.
import { useEffect, useState } from 'react';

export function parseHash(): { path: string; query: URLSearchParams } {
  const raw = window.location.hash.replace(/^#/, '') || '/';
  const [path, qs] = raw.split('?');
  return { path: path || '/', query: new URLSearchParams(qs ?? '') };
}

export function navigate(to: string) {
  window.location.hash = to;
  window.scrollTo({ top: 0 });
}

export function useRoute() {
  const [route, setRoute] = useState(parseHash);
  useEffect(() => {
    const on = () => setRoute(parseHash());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}

/** Pequeño bus de eventos para abrir el glosario desde cualquier texto. */
type TermListener = (id: string) => void;
const termListeners = new Set<TermListener>();
export const showTerm = (id: string) => termListeners.forEach((l) => l(id));
export const onShowTerm = (l: TermListener) => { termListeners.add(l); return () => { termListeners.delete(l); }; };
