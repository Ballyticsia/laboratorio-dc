import { useEffect, useState, type ReactNode } from 'react';
import { useStore } from '../store';
import { onShowTerm, useRoute } from '../router';
import { GLOSSARY } from '../data/glossary';
import { TutorPanel } from './TutorPanel';

export const NAV: { group: string; items: { to: string; label: string; ico: string }[] }[] = [
  { group: 'Aprender', items: [
    { to: '/', label: 'Inicio', ico: '⌂' },
    { to: '/ruta', label: 'Mi ruta de aprendizaje', ico: '🧭' },
    { to: '/tutor', label: 'Profesor personal de IA', ico: '🎓' },
  ] },
  { group: 'Academias', items: [
    { to: '/academia/f0', label: 'Fundamentos de computación', ico: '💻' },
    { to: '/academia/f1', label: 'Academia Linux', ico: '🐧' },
    { to: '/academia/f2', label: 'Academia de programación', ico: '🐍' },
    { to: '/academia/f3', label: 'Academia de redes', ico: '🌐' },
    { to: '/academia/f4', label: 'Fundamentos de ciberseguridad', ico: '🛡️' },
    { to: '/academia/f5', label: 'Seguridad de aplicaciones web', ico: '🕸️' },
  ] },
  { group: 'Practicar', items: [
    { to: '/laboratorios', label: 'Laboratorios virtuales', ico: '🧪' },
    { to: '/terminal', label: 'Terminal interactiva', ico: '⌨️' },
    { to: '/editor', label: 'Editor de código', ico: '📝' },
    { to: '/redes', label: 'Simulador de redes', ico: '🔀' },
    { to: '/ctf', label: 'Desafíos y CTF educativos', ico: '🚩' },
    { to: '/forense', label: 'Análisis forense', ico: '🔎' },
    { to: '/blue-team', label: 'Blue Team', ico: '🔵' },
    { to: '/ofensiva', label: 'Seguridad ofensiva autorizada', ico: '🎯' },
    { to: '/proyectos', label: 'Proyectos prácticos', ico: '📦' },
  ] },
  { group: 'Consultar', items: [
    { to: '/biblioteca', label: 'Biblioteca de conocimientos', ico: '📚' },
    { to: '/glosario', label: 'Glosario interactivo', ico: '📖' },
  ] },
  { group: 'Mi avance', items: [
    { to: '/errores', label: 'Mis errores', ico: '🩹' },
    { to: '/evaluaciones', label: 'Evaluaciones', ico: '📋' },
    { to: '/progreso', label: 'Mi progreso', ico: '📈' },
  ] },
];

function isActive(path: string, to: string) {
  if (to === '/') return path === '/';
  return path === to || path.startsWith(to + '/');
}

export function Layout({ children, title, wide }: { children: ReactNode; title: string; wide?: boolean }) {
  const { progress, update, toasts, setTutorCtx } = useStore();
  const { path } = useRoute();
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState<string | null>(null);

  useEffect(() => onShowTerm(setTerm), []);
  useEffect(() => { setOpen(false); setTutorCtx({ route: path }); }, [path, setTutorCtx]);
  useEffect(() => { document.title = `${title} · Cyber Mastery AI`; }, [title]);

  const g = term ? GLOSSARY.find((x) => x.id === term) : null;

  return (
    <div className="app">
      <aside className={`sidebar ${open ? 'open' : ''}`} aria-label="Navegación principal">
        <div className="brand">
          <div className="brand-logo">CM</div>
          <div><div className="brand-name">Cyber Mastery AI</div><div className="brand-sub">Academia personal</div></div>
        </div>
        <nav className="nav">
          {NAV.map((grp) => (
            <div key={grp.group}>
              <div className="nav-group">{grp.group}</div>
              {grp.items.map((it) => (
                <a key={it.to} href={`#${it.to}`} className={isActive(path, it.to) ? 'active' : ''}><span className="ico" aria-hidden>{it.ico}</span>{it.label}</a>
              ))}
            </div>
          ))}
        </nav>
      </aside>
      {open && <div className="popover-back" style={{ zIndex: 54, background: 'rgba(0,0,0,.4)' }} onClick={() => setOpen(false)} />}
      <div className="main">
        <header className="topbar">
          <div className="row" style={{ flexWrap: 'nowrap', minWidth: 0 }}>
            <button className="btn small menu-btn" type="button" onClick={() => setOpen(true)} aria-label="Abrir menú">☰</button>
            <span className="crumbs">{title}</span>
          </div>
          <div className="actions">
            <button className="btn small ghost" type="button" onClick={() => update((p) => ({ ...p, theme: p.theme === 'dark' ? 'light' : 'dark' }))} aria-label="Cambiar tema">{progress.theme === 'dark' ? '☀️ Claro' : '🌙 Oscuro'}</button>
          </div>
        </header>
        <main className={`content ${wide ? 'wide' : ''}`}>{children}</main>
      </div>
      <TutorPanel />
      {g && (
        <div className="popover-back" onClick={() => setTerm(null)}>
          <div className="card popover" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={`Glosario: ${g.term}`}>
            <div className="spread"><h3 style={{ margin: 0 }}>{g.term}</h3><button className="btn small ghost" type="button" onClick={() => setTerm(null)}>✕</button></div>
            <p><strong>En simple:</strong> {g.simple}</p>
            <p><strong>Definición profesional:</strong> {g.pro}</p>
            <p><strong>Analogía:</strong> {g.analogy}</p>
            <p><strong>Ejemplo:</strong> <span className="mono">{g.example}</span></p>
            <p><strong>En ciberseguridad:</strong> {g.security}</p>
            {g.related.length > 0 && <div className="row small">Relacionados: {g.related.map((r) => { const t = GLOSSARY.find((x) => x.id === r); return t ? <button key={r} type="button" className="chip" onClick={() => setTerm(r)}>{t.term}</button> : null; })}</div>}
            {g.refs && <div className="small" style={{ marginTop: 8 }}>Referencias: {g.refs.map((r) => <a key={r.url} href={r.url} target="_blank" rel="noreferrer noopener" style={{ marginRight: 10 }}>{r.label} ↗</a>)}</div>}
          </div>
        </div>
      )}
      <div className="toasts" aria-live="polite">{toasts.map((t) => <div key={t.id} className="toast">{t.msg}</div>)}</div>
    </div>
  );
}
