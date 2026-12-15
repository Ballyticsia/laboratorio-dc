import { useSyncExternalStore, type ReactNode, type MouseEvent } from 'react';

/** Enrutador mínimo basado en el hash (#/ruta): funciona en cualquier hosting estático. */
function current() { return window.location.hash.replace(/^#/, '') || '/'; }
function subscribe(cb: () => void) { window.addEventListener('hashchange', cb); return () => window.removeEventListener('hashchange', cb); }

export function useRoute(): string { return useSyncExternalStore(subscribe, current, () => '/'); }
export function navigate(to: string) { window.location.hash = to; }

export function Link({ to, children, className, title }: { to: string; children: ReactNode; className?: string; title?: string }) {
  return (
    <a href={`#${to}`} className={className} title={title} onClick={(e: MouseEvent) => { if (e.metaKey || e.ctrlKey) return; }}>
      {children}
    </a>
  );
}

/** Divide la ruta y extrae parámetros: match('/leccion/:id', path). */
export function match(pattern: string, path: string): Record<string, string> | null {
  const a = pattern.split('/').filter(Boolean), b = path.split('?')[0].split('/').filter(Boolean);
  if (a.length !== b.length) return null;
  const out: Record<string, string> = {};
  for (let i = 0; i < a.length; i++) {
    if (a[i].startsWith(':')) out[a[i].slice(1)] = decodeURIComponent(b[i]);
    else if (a[i] !== b[i]) return null;
  }
  return out;
}
