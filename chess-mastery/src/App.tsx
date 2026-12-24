import { useEffect, useState, type ReactNode } from 'react';
import { BookOpen, Castle, ChartLine, Cpu, Crown, Eye, Flag, FlaskConical, GraduationCap, History, House, Menu, MessagesSquare, Settings, Swords, Target, Timer, Trophy, Zap } from 'lucide-react';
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

type Ico = typeof House;
interface NavItem { to: string; label: string; ico: Ico; group: string }
const NAV: NavItem[] = [
  { to: '/', label: 'Inicio', ico: House, group: 'Tu academia' },
  { to: '/academia', label: 'Academia', ico: GraduationCap, group: 'Tu academia' },
  { to: '/practica', label: 'Práctica rápida', ico: Timer, group: 'Tu academia' },
  { to: '/profesor', label: 'Profesor personal', ico: MessagesSquare, group: 'Tu academia' },
  { to: '/jugar/guiado', label: 'Partidas guiadas', ico: Swords, group: 'Jugar' },
  { to: '/jugar/independiente', label: 'Contra la computadora', ico: Cpu, group: 'Jugar' },
  { to: '/tacticas', label: 'Táctica', ico: Zap, group: 'Entrenar' },
  { to: '/estrategia', label: 'Estrategia', ico: Target, group: 'Entrenar' },
  { to: '/visualizacion', label: 'Visualización', ico: Eye, group: 'Entrenar' },
  { to: '/laboratorio', label: 'Laboratorio', ico: FlaskConical, group: 'Entrenar' },
  { to: '/aperturas', label: 'Aperturas', ico: BookOpen, group: 'Fases de la partida' },
  { to: '/medio-juego', label: 'Medio juego', ico: Castle, group: 'Fases de la partida' },
  { to: '/finales', label: 'Finales', ico: Flag, group: 'Fases de la partida' },
  { to: '/mate', label: 'Jaque mate', ico: Crown, group: 'Fases de la partida' },
  { to: '/analisis', label: 'Mis partidas', ico: ChartLine, group: 'Tu evolución' },
  { to: '/errores', label: 'Mis errores', ico: History, group: 'Tu evolución' },
  { to: '/desafios', label: 'Desafíos y exámenes', ico: Trophy, group: 'Tu evolución' },
  { to: '/configuracion', label: 'Configuración', ico: Settings, group: 'Tu evolución' },
];
const QUICK: [string, Ico, string][] = [['/', House, 'Inicio'], ['/academia', GraduationCap, 'Academia'], ['/practica', Timer, 'Práctica'], ['/jugar/guiado', Swords, 'Jugar'], ['/tacticas', Zap, 'Táctica']];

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
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', ui === 'dark' ? '#111113' : '#ffffff');
  }, [ui, settings.palette, settings.accent, settings.textSize]);
  useEffect(() => { setOpen(false); window.scrollTo(0, 0); }, [path]);

  const base = '/' + (path.split('/')[1] ?? '');
  const isActive = (to: string) => (to === '/' ? path === '/' : path === to || (to !== '/jugar/guiado' && to !== '/jugar/independiente' && base === to) || path.startsWith(to + '/'));
  const groups = [...new Set(NAV.map((n) => n.group))];

  return (
    <div className="shell">
      <aside className={`sidebar ${open ? 'open' : ''}`} aria-label="Menú principal">
        <Link to="/" className="brand"><span className="brand-mark"><img src="pieces/wN.svg" alt="" /></span>Chess Mastery</Link>
        {groups.map((g) => (
          <div key={g}>
            <div className="nav-group">{g}</div>
            {NAV.filter((n) => n.group === g).map((n) => (
              <Link key={n.to} to={n.to} className={`nav-link ${isActive(n.to) ? 'active' : ''}`} aria-current={isActive(n.to) ? 'page' : undefined}><n.ico className="nav-ico" size={18} strokeWidth={1.75} aria-hidden />{n.label}</Link>
            ))}
          </div>
        ))}
      </aside>
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
      <div>
        <header className="topbar">
          <button className="icon-btn" onClick={() => setOpen(true)} aria-label="Abrir menú"><Menu size={22} strokeWidth={1.75} /></button>
          <Link to="/" className="brand"><span className="brand-mark"><img src="pieces/wN.svg" alt="" /></span>Chess Mastery</Link>
        </header>
        <main className="main"><ErrorBoundary resetKey={path}>{route(path)}</ErrorBoundary></main>
      </div>
      <nav className="bottom-nav" aria-label="Navegación rápida">
        {QUICK.map(([to, I, l]) => (
          <Link key={to} to={to} className={isActive(to) ? 'active' : ''} aria-current={isActive(to) ? 'page' : undefined}><I size={22} strokeWidth={isActive(to) ? 2.1 : 1.6} aria-hidden />{l}</Link>
        ))}
      </nav>
    </div>
  );
}
