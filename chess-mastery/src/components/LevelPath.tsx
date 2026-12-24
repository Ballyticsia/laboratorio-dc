import { LEVELS, lessonsOfLevel } from '../curriculum';
import { useProgress } from '../progress/store';
import { Link } from '../router';
import { MODULE_LOOK, ModuleIcon, ProgressRing, modStyle } from './Visual';

/** El camino de la academia: un nodo por nivel, con su icono y un anillo de progreso. */
export default function LevelPath({ current, onPick, label = 'Niveles' }: { current?: number; onPick?: (level: number) => void; label?: string }) {
  const p = useProgress();
  return (
    <ol className="lpath" aria-label={label}>
      {LEVELS.map((lv) => {
        const ls = lessonsOfLevel(lv.level);
        const dom = ls.filter((l) => p.lessons[l.id]?.status === 'dominada').length;
        const started = ls.filter((l) => p.lessons[l.id]).length;
        const now = current === lv.level;
        const inner = (
          <>
            {now && <span className="lp-here">Estás aquí</span>}
            <ProgressRing value={ls.length ? dom / ls.length : 0} size={66} stroke={5} color={MODULE_LOOK[lv.module].color} label={`${dom} de ${ls.length} lecciones dominadas`}>
              <ModuleIcon mod={lv.module} size={44} />
            </ProgressRing>
            <span className="lp-n">Nivel {lv.level}</span>
            <span className="lp-t">{lv.title}</span>
            <span className="lp-s">{ls.length ? (dom ? `${dom}/${ls.length} dominadas` : started ? 'empezado' : `${ls.length} lecciones`) : 'en preparación'}</span>
          </>
        );
        return (
          <li key={lv.level} className={`${now ? 'now' : ''} ${ls.length && dom === ls.length ? 'full' : ''}`} style={modStyle(lv.module)}>
            {onPick ? <button onClick={() => onPick(lv.level)}>{inner}</button> : <Link to="/academia">{inner}</Link>}
          </li>
        );
      })}
    </ol>
  );
}
