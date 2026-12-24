import { useEffect, useState } from 'react';

/** true mientras la consulta de medios se cumple (p. ej. pantalla de celular). */
export function useMedia(query: string): boolean {
  const get = () => typeof window !== 'undefined' && !!window.matchMedia?.(query).matches;
  const [on, setOn] = useState(get);
  useEffect(() => {
    const m = window.matchMedia?.(query);
    if (!m) return;
    const fn = () => setOn(m.matches);
    fn();
    m.addEventListener?.('change', fn);
    return () => m.removeEventListener?.('change', fn);
  }, [query]);
  return on;
}

/** Pantalla estrecha (celular en vertical). */
export const PHONE = '(max-width: 720px)';
/** Pantalla táctil sin ratón. */
export const TOUCH = '(pointer: coarse)';
