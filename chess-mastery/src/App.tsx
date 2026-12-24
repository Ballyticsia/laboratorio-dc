import { useEffect, useState, type ReactNode } from 'react';
import { ChartLine, GraduationCap, House, Menu, Settings, Swords, Timer, X } from 'lucide-react';
import { useRoute, match, Link } from './router';
import { useProgress } from './progress/store';
import { lessonsById } from './curriculum';
import Dashboard from './pages/Dashboard';
import Academy from './pages/Academy';
import LessonPage from './pages/LessonPage';
import TutorPage from './pages/TutorPage';
import PlayPage from './pages/PlayPage';
import ModulePage from './pages/ModulePage';
import VisualizationPage from './pages/VisualizationPage';
import LabPage from './pages/LabPage';
import OpeningsPage from './pages/OpeningsPage';
import AnalysisPage from './pages/AnalysisPage';
import ErrorsPage from './pages/ErrorsPage';
import ChallengesPage from './pages/ChallengesPage';
import SettingsPage from './pages/SettingsPage';
import DiagnosticPage from './pages/DiagnosticPage';
import PracticePage from './pages/PracticePage';
import RushPage from './pages/RushPage';
import PuzzlesPage from './pages/PuzzlesPage';
import CarlsenPage from './pages/CarlsenPage';
import ErrorBoundary from './components/ErrorBoundary';

type Ico = typeof House;
interface Section { id: string; label: string; to: string; pages: [string, string][]; owns: string[] }
/** Navegación por secciones, como en un sitio de ajedrez: pocas entradas arriba y sus páginas debajo. */
const SECTIONS: Section[] = [
  { id: 'inicio', label: 'Inicio', to: '/', pages: [], owns: [] },
  { id: 'aprender', label: 'Aprender', to: '/academia', owns: ['/academia', '/leccion', '/diagnostico', '/pensar', '/tacticas', '/estrategia', '/medio-juego', '/finales', '/mate', '/aperturas', '/visualizacion', '/carlsen'],
    pages: [['/academia', 'Academia'], ['/tacticas', 'Táctica'], ['/estrategia', 'Estrategia'], ['/aperturas', 'Aperturas'], ['/medio-juego', 'Medio juego'], ['/finales', 'Finales'], ['/mate', 'Jaque mate'], ['/visualizacion', 'Visualización'], ['/carlsen', 'Partidas de Carlsen']] },
  { id: 'jugar', label: 'Jugar', to: '/jugar/guiado', owns: ['/jugar'],
    pages: [['/jugar/guiado', 'Partida guiada'], ['/jugar/semiguiado', 'Semiguiada'], ['/jugar/independiente', 'Contra la computadora']] },
  { id: 'entrenar', label: 'Entrenar', to: '/practica', owns: ['/practica', '/problemas', '/contrarreloj', '/desafios', '/profesor', '/laboratorio'],
    pages: [['/practica', 'Práctica rápida'], ['/problemas', 'Problemas'], ['/contrarreloj', 'Contrarreloj'], ['/desafios', 'Desafíos y exámenes'], ['/profesor', 'Profesor personal'], ['/laboratorio', 'Laboratorio']] },
  { id: 'revisar', label: 'Mis partidas', to: '/analisis', owns: ['/analisis', '/errores'],
    pages: [['/analisis', 'Partidas analizadas'], ['/errores', 'Mis errores']] },
];
const QUICK: [string, Ico, string, string][] = [['/', House, 'Inicio', 'inicio'], ['/academia', GraduationCap, 'Aprender', 'aprender'], ['/practica', Timer, 'Entrenar', 'entrenar'], ['/jugar/guiado', Swords, 'Jugar', 'jugar'], ['/analisis', ChartLine, 'Partidas', 'revisar']];

function sectionOf(path: string): string {
  if (path === '/' || path === '') return 'inicio';
  for (const s of SECTIONS) if (s.owns.some((o) => path === o || path.startsWith(o + '/'))) return s.id;
  return '';
}

/** Tema efectivo: el elegido, o el de claude.ai (data-theme) o el del sistema si es «Automático». */
function useUiTheme(pref: 'auto' | 'dark' | 'light'): 'dark' | 'light' {
  const read = (): 'dark' | 'light' => {
    const t = document.documentElement.dataset.theme;
    if (t === 'dark' || t === 'light') return t;
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  };
  const [sys, setSys] = useState(read);
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    const upd = () => setSys(read());
    mq?.addEventListener?.('change', upd);
    const mo = new MutationObserver(upd);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => { mq?.removeEventListener?.('change', upd); mo.disconnect(); };
  }, []);
  return pref === 'auto' ? sys : pref;
}

function route(path: string): ReactNode {
  let p;
  if (path === '/' || path === '') return <Dashboard />;
  if (path === '/academia') return <Academy />;
  if ((p = match('/leccion/:id', path))) return lessonsById[p.id] ? <LessonPage id={p.id} /> : <NotFound />;
  if (path === '/profesor') return <TutorPage />;
  if (path === '/practica') return <PracticePage />;
  if (path === '/contrarreloj') return <RushPage />;
  if (path === '/problemas') return <PuzzlesPage />;
  if (path === '/carlsen' || path.startsWith('/carlsen/')) return <CarlsenPage />;
  if ((p = match('/jugar/:mode', path))) return <PlayPage initialMode={p.mode} />;
  if (path === '/jugar') return <PlayPage initialMode="semiguiado" />;
  if (path === '/tacticas') return <ModulePage module="tacticas" />;
  if (path === '/estrategia') return <ModulePage module="estrategia" />;
  if (path === '/medio-juego') return <ModulePage module="medio" />;
  if (path === '/finales') return <ModulePage module="finales" />;
  if (path === '/mate') return <ModulePage module="mate" />;
  if (path === '/pensar') return <ModulePage module="pensar" />;
  if (path === '/visualizacion') return <VisualizationPage />;
  if (path.startsWith('/laboratorio')) return <LabPage />;
  if (path === '/aperturas') return <OpeningsPage />;
  if (path.startsWith('/analisis')) return <AnalysisPage />;
  if (path === '/errores') return <ErrorsPage />;
  if (path === '/desafios') return <ChallengesPage />;
  if (path === '/diagnostico') return <DiagnosticPage />;
  if (path === '/configuracion') return <SettingsPage />;
  return <NotFound />;
}

function NotFound() {
  return <div className="empty"><h2>Página no encontrada</h2><Link to="/" className="btn">Volver al inicio</Link></div>;
}

export default function App() {
  const path = useRoute();
  const { settings } = useProgress();
  const [open, setOpen] = useState(false);
  const ui = useUiTheme(settings.theme);
  useEffect(() => {
    const d = document.documentElement.dataset;
    d.ui = ui;
    d.palette = settings.palette;
    d.accent = settings.accent;
    d.text = settings.textSize;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', ui === 'dark' ? '#0a0a0a' : '#111111');
  }, [ui, settings.palette, settings.accent, settings.textSize]);
  useEffect(() => { setOpen(false); window.scrollTo(0, 0); }, [path]);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', esc);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', esc); document.body.style.overflow = ''; };
  }, [open]);

  const sec = sectionOf(path);
  const section = SECTIONS.find((x) => x.id === sec);
  const pageActive = (to: string) => path === to || path.startsWith(to + '/') || (to === '/jugar/semiguiado' && path === '/jugar');

  return (
    <div className="app">
      <header className="mast">
        <div className="mast-in">
          <Link to="/" className="brand" aria-label="Chess Mastery, inicio"><img src="pieces/wN.svg" alt="" />Chess Mastery</Link>
          <nav className="mast-nav" aria-label="Secciones">
            {SECTIONS.map((x) => <Link key={x.id} to={x.to} className={sec === x.id ? 'active' : ''} aria-current={sec === x.id ? 'page' : undefined}>{x.label}</Link>)}
          </nav>
          <div className="mast-tools">
            <Link to="/configuracion" className={`icon-btn ${path === '/configuracion' ? 'active' : ''}`} title="Configuración" aria-label="Configuración"><Settings size={20} strokeWidth={1.8} /></Link>
            <button className="icon-btn menu-btn" onClick={() => setOpen(true)} aria-label="Abrir menú" aria-expanded={open}><Menu size={22} strokeWidth={1.8} /></button>
          </div>
        </div>
      </header>
      {section && section.pages.length > 0 && (
        <nav className="subnav" aria-label={section.label}>
          <div className="subnav-in">
            {section.pages.map(([to, l]) => <Link key={to} to={to} className={pageActive(to) ? 'active' : ''} aria-current={pageActive(to) ? 'page' : undefined}>{l}</Link>)}
          </div>
        </nav>
      )}
      {open && (
        <div className="sheet" role="dialog" aria-modal="true" aria-label="Menú">
          <div className="sheet-head">
            <span className="brand"><img src="pieces/wN.svg" alt="" />Chess Mastery</span>
            <button className="icon-btn" onClick={() => setOpen(false)} aria-label="Cerrar menú" autoFocus><X size={22} strokeWidth={1.8} /></button>
          </div>
          <div className="sheet-body">
            {SECTIONS.map((x) => (
              <section key={x.id}>
                <h2><Link to={x.to}>{x.label}</Link></h2>
                {x.pages.map(([to, l]) => <Link key={to} to={to} className={pageActive(to) ? 'active' : ''}>{l}</Link>)}
              </section>
            ))}
            <section><h2><Link to="/configuracion">Configuración</Link></h2></section>
          </div>
        </div>
      )}
      <main className="main"><ErrorBoundary resetKey={path}>{route(path)}</ErrorBoundary></main>
      <nav className="bottom-nav" aria-label="Navegación rápida">
        {QUICK.map(([to, I, l, id]) => (
          <Link key={to} to={to} className={sec === id ? 'active' : ''} aria-current={sec === id ? 'page' : undefined}><I size={22} strokeWidth={sec === id ? 2.1 : 1.6} aria-hidden />{l}</Link>
        ))}
      </nav>
    </div>
  );
}
