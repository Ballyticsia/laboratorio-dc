import { useEffect, useState, type ReactNode } from 'react';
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
import ErrorBoundary from './components/ErrorBoundary';

interface NavItem { to: string; label: string; ico: string; group: string }
const NAV: NavItem[] = [
  { to: '/', label: 'Inicio y progreso', ico: '◉', group: 'Tu academia' },
  { to: '/academia', label: 'Academia', ico: '▤', group: 'Tu academia' },
  { to: '/practica', label: 'Práctica rápida', ico: '⏱', group: 'Tu academia' },
  { to: '/profesor', label: 'Profesor personal', ico: '✦', group: 'Tu academia' },
  { to: '/jugar/guiado', label: 'Partidas guiadas', ico: '♞', group: 'Jugar' },
  { to: '/jugar/independiente', label: 'Contra la computadora', ico: '♚', group: 'Jugar' },
  { to: '/tacticas', label: 'Entrenamiento táctico', ico: '⚡', group: 'Entrenar' },
  { to: '/estrategia', label: 'Entrenamiento estratégico', ico: '◈', group: 'Entrenar' },
  { to: '/visualizacion', label: 'Laboratorio de visualización', ico: '◎', group: 'Entrenar' },
  { to: '/laboratorio', label: 'Laboratorio de posiciones', ico: '⌬', group: 'Entrenar' },
  { to: '/aperturas', label: 'Aperturas', ico: '♙', group: 'Fases de la partida' },
  { to: '/medio-juego', label: 'Medio juego', ico: '♜', group: 'Fases de la partida' },
  { to: '/finales', label: 'Finales', ico: '♔', group: 'Fases de la partida' },
  { to: '/mate', label: 'Academia de jaque mate', ico: '#', group: 'Fases de la partida' },
  { to: '/analisis', label: 'Análisis de mis partidas', ico: '≋', group: 'Tu evolución' },
  { to: '/errores', label: 'Historial de errores', ico: '!', group: 'Tu evolución' },
  { to: '/desafios', label: 'Evaluaciones y desafíos', ico: '★', group: 'Tu evolución' },
  { to: '/configuracion', label: 'Configuración', ico: '⚙', group: 'Tu evolución' },
];

function route(path: string): ReactNode {
  let p;
  if (path === '/' || path === '') return <Dashboard />;
  if (path === '/academia') return <Academy />;
  if ((p = match('/leccion/:id', path))) return lessonsById[p.id] ? <LessonPage id={p.id} /> : <NotFound />;
  if (path === '/profesor') return <TutorPage />;
  if (path === '/practica') return <PracticePage />;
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
  useEffect(() => {
    const d = document.documentElement.dataset;
    d.theme = settings.theme;
    d.palette = settings.palette;
    d.accent = settings.accent;
    d.text = settings.textSize;
  }, [settings.theme, settings.palette, settings.accent, settings.textSize]);
  useEffect(() => { setOpen(false); window.scrollTo(0, 0); }, [path]);

  const base = '/' + (path.split('/')[1] ?? '');
  const isActive = (to: string) => (to === '/' ? path === '/' : path === to || (to !== '/jugar/guiado' && to !== '/jugar/independiente' && base === to) || path.startsWith(to + '/'));
  const groups = [...new Set(NAV.map((n) => n.group))];

  return (
    <div className="shell">
      <aside className={`sidebar ${open ? 'open' : ''}`} aria-label="Menú principal">
        <div className="brand"><img src="pieces/wN.svg" alt="" /><div>Chess Mastery<small>Academia personal</small></div></div>
        {groups.map((g) => (
          <div key={g}>
            <div className="nav-group">{g}</div>
            {NAV.filter((n) => n.group === g).map((n) => (
              <Link key={n.to} to={n.to} className={`nav-link ${isActive(n.to) ? 'active' : ''}`}><span className="nav-ico">{n.ico}</span>{n.label}</Link>
            ))}
          </div>
        ))}
      </aside>
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
      <div>
        <header className="topbar">
          <button className="btn ghost sm" onClick={() => setOpen(true)} aria-label="Abrir menú">☰</button>
          <div className="brand"><img src="pieces/wN.svg" alt="" />Chess Mastery</div>
        </header>
        <main className="main"><ErrorBoundary resetKey={path}>{route(path)}</ErrorBoundary></main>
      </div>
      <nav className="bottom-nav" aria-label="Navegación rápida">
        {[['/', '◉', 'Inicio'], ['/academia', '▤', 'Academia'], ['/practica', '⏱', 'Práctica'], ['/jugar/guiado', '♞', 'Jugar'], ['/tacticas', '⚡', 'Táctica']].map(([to, i, l]) => (
          <Link key={to} to={to} className={isActive(to) ? 'active' : ''}><span>{i}</span>{l}</Link>
        ))}
      </nav>
    </div>
  );
}
