import { useRoute } from './router';
import { Home, Roadmap, Academy, LessonPage, Reinforce, Review, NotFound } from './pages/Learn';
import { Labs, MissionPage } from './pages/Labs';
import { TerminalPage, EditorPage, NetworkPage, CtfPage, ForensicsPage, BlueTeamPage, OffensivePage, ProjectsPage, ProjectPage } from './pages/Practice';
import { TutorPage, GlossaryPage, LibraryPage, ErrorsPage, AssessmentsPage, ProgressPage } from './pages/Me';

export function App() {
  const { path } = useRoute();
  const seg = path.split('/').filter(Boolean);
  const key = path; // fuerza un montaje limpio al cambiar de página
  const page = (() => {
    switch (seg[0]) {
      case undefined: return <Home />;
      case 'ruta': return <Roadmap />;
      case 'tutor': return <TutorPage />;
      case 'academia': return seg[1] ? <Academy phaseId={seg[1]} /> : <Roadmap />;
      case 'leccion': return seg[1] ? <LessonPage id={seg[1]} /> : <Roadmap />;
      case 'refuerzo': return seg[1] ? <Reinforce skill={seg[1]} /> : <ErrorsPage />;
      case 'repaso': return <Review />;
      case 'laboratorios': return seg[1] ? <MissionPage id={seg[1]} /> : <Labs />;
      case 'terminal': return <TerminalPage />;
      case 'editor': return <EditorPage />;
      case 'redes': return <NetworkPage />;
      case 'ctf': return <CtfPage />;
      case 'forense': return <ForensicsPage />;
      case 'blue-team': return <BlueTeamPage />;
      case 'ofensiva': return <OffensivePage />;
      case 'proyectos': return seg[1] ? <ProjectPage id={seg[1]} /> : <ProjectsPage />;
      case 'biblioteca': return <LibraryPage />;
      case 'glosario': return <GlossaryPage />;
      case 'errores': return <ErrorsPage />;
      case 'evaluaciones': return <AssessmentsPage />;
      case 'progreso': return <ProgressPage />;
      default: return <NotFound />;
    }
  })();
  return <div key={key} style={{ display: 'contents' }}>{page}</div>;
}
