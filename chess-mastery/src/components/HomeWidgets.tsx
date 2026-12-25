/** Piezas del Inicio: racha de la semana, calendario de entrenamiento, minigráficas, última partida y medallas. */
import type { CSSProperties } from 'react';
import {
  Award, Castle, Compass, Eye, Flame, Footprints, GraduationCap, Layers, Lock, Puzzle, RotateCcw, Star, Swords, Target, Timer, Trophy, Wrench,
} from 'lucide-react';
import { today, type GameRecord, type Progress } from '../progress/store';
import { ACHIEVEMENTS, addDays, currentStreak } from '../progress/learning';
import { myScore } from '../progress/rating';
import { personaOf } from '../engine/personas';
import { RivalAvatar } from './RivalAvatar';
import { Link } from '../router';
import { plural } from '../ui/text';

const DOW = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const DOW_LONG = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
/** Lunes de la semana de `d` (las fechas son AAAA-MM-DD locales). */
const mondayOf = (d: string) => addDays(d, -((new Date(d + 'T12:00:00Z').getUTCDay() + 6) % 7));
/** Días en que hubo alguna actividad (ejercicio, lección, problema, contrarreloj o partida). */
export const activeDays = (p: Progress) => new Set(p.history.map((h) => h.date));

/** La racha con los siete días de esta semana: hechos, hoy y los que faltan. */
export function StreakWeek({ p }: { p: Progress }) {
  const t = today();
  const streak = currentStreak(p);
  const on = activeDays(p);
  const mon = mondayOf(t);
  const days = DOW.map((_, i) => addDays(mon, i));
  const doneToday = on.has(t);
  const msg = doneToday
    ? streak > 1 ? `Racha a salvo. Vuelve mañana para llegar a ${streak + 1} días.` : 'Primer día hecho. Vuelve mañana para seguir la racha.'
    : streak > 0 ? `Entrena hoy para llegar a ${plural(streak + 1, 'día')}.` : 'Haz un ejercicio, un problema o una partida para empezar una racha.';
  return (
    <div className={`hm-streak${streak ? ' on' : ''}`}>
      <div className="hm-streak-n">
        <Flame size={30} strokeWidth={2.2} aria-hidden className="hm-flame" />
        <span><b>{streak}</b><small>{streak === 1 ? 'día seguido' : 'días seguidos'}</small></span>
      </div>
      <ol className="hm-week" aria-label="Esta semana">
        {days.map((d, i) => {
          const st = d > t ? 'future' : on.has(d) ? 'done' : d === t ? 'today' : 'off';
          const word = st === 'done' ? 'entrenaste' : st === 'today' ? 'hoy, por hacer' : st === 'future' ? 'todavía no llega' : 'sin entrenar';
          return <li key={d} className={st} title={`${DOW_LONG[i]}: ${word}`}><span aria-hidden>{DOW[i]}</span><i aria-hidden>{st === 'done' ? <Flame size={13} strokeWidth={2.6} /> : null}</i><span className="sr-only">{DOW_LONG[i]}: {word}</span></li>;
        })}
      </ol>
      <p className="hm-streak-msg">{msg}</p>
    </div>
  );
}

/** Las últimas semanas, un cuadrito por día: más oscuro cuanta más experiencia ganaste. */
export function ActivityCalendar({ p, weeks = 12 }: { p: Progress; weeks?: number }) {
  const t = today();
  const start = addDays(mondayOf(t), -7 * (weeks - 1));
  const byDate = new Map(p.history.map((h) => [h.date, h]));
  const cols: { d: string; lv: number; xp: number }[][] = [];
  let active = 0, total = 0;
  for (let w = 0; w < weeks; w++) {
    const col = [];
    for (let i = 0; i < 7; i++) {
      const d = addDays(start, w * 7 + i);
      const h = byDate.get(d);
      const lv = d > t ? -1 : !h ? 0 : h.xp < 30 ? 1 : h.xp < 80 ? 2 : 3;
      if (d <= t) { total++; if (h) active++; }
      col.push({ d, lv, xp: h?.xp ?? 0 });
    }
    cols.push(col);
  }
  return (
    <div className="hm-cal-wrap">
      <div className="hm-cal" role="img" aria-label={`Entrenaste ${plural(active, 'día')} de los últimos ${total}.`}>
        {cols.map((c, i) => <div key={i} className="hm-cal-col">{c.map((x) => <i key={x.d} className={`lv${x.lv}`} title={x.lv < 0 ? '' : `${x.d}: ${x.lv ? `${x.xp} XP` : 'sin entrenar'}`} />)}</div>)}
      </div>
      <div className="hm-cal-foot faint small"><span>hace {weeks} semanas</span><span className="hm-cal-key" aria-hidden>menos <i className="lv0" /><i className="lv1" /><i className="lv2" /><i className="lv3" /> más</span><span>hoy</span></div>
      <p className="small muted">{active ? `Entrenaste ${plural(active, 'día')} de los últimos ${total}.` : 'Todavía no hay días de entrenamiento. Cada ejercicio, problema o partida pinta el cuadrito de hoy.'}</p>
    </div>
  );
}

/** Minigráfica de una serie (puntuación por partida o por problema). */
export function Sparkline({ values, label }: { values: number[]; label: string }) {
  if (values.length < 2) return null;
  const lo = Math.min(...values), hi = Math.max(...values), span = hi - lo || 1;
  const pts = values.map((v, i) => [(i / (values.length - 1)) * 100, 30 - ((v - lo) / span) * 26]);
  const line = pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  return (
    <svg className="hm-spark" viewBox="0 0 100 32" preserveAspectRatio="none" role="img" aria-label={label}>
      <polygon points={`0,32 ${line} 100,32`} className="hm-spark-a" />
      <polyline points={line} className="hm-spark-l" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

const when = (iso: string) => {
  const d = iso.slice(0, 10), t = today();
  const local = (() => { const x = new Date(iso); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; })();
  const day = isNaN(new Date(iso).getTime()) ? d : local;
  if (day === t) return 'hoy';
  if (day === addDays(t, -1)) return 'ayer';
  const n = Math.round((new Date(t + 'T12:00:00Z').getTime() - new Date(day + 'T12:00:00Z').getTime()) / 864e5);
  return n > 0 && n < 31 ? `hace ${n} días` : day.split('-').reverse().join('/');
};

/** La última partida terminada, con su resultado y el paso siguiente: revisarla. */
export function LastGame({ g }: { g?: GameRecord }) {
  if (!g) {
    const r = personaOf(3);
    return (
      <div className="hm-game empty">
        <RivalAvatar persona={r} size={52} />
        <div>
          <p className="hm-game-t">Aún no hay partidas</p>
          <p className="small muted">Juega una partida y aquí verás el resultado, tu precisión y un botón para revisarla jugada a jugada.</p>
          <Link to="/jugar/guiado" className="btn primary sm"><Swords size={15} />Jugar con el profesor</Link>
        </div>
      </div>
    );
  }
  const s = myScore(g);
  const word = s === 1 ? 'Ganaste' : s === 0 ? 'Perdiste' : s === 0.5 ? 'Tablas' : 'Sin terminar';
  const cls = s === 1 ? 'w' : s === 0 ? 'l' : 'd';
  const imported = g.mode === 'importada' || g.level <= 0;
  const rival = imported ? null : personaOf(g.level);
  const moves = Math.ceil(g.sans.length / 2);
  return (
    <div className="hm-game">
      {rival ? <RivalAvatar persona={rival} size={52} /> : <span className="hm-game-imp" aria-hidden><Swords size={24} /></span>}
      <div>
        <p className="hm-game-t"><span className={`hm-res r-${cls}`}>{word}</span>{rival ? <>contra {rival.name}</> : 'Partida importada'}</p>
        <p className="small muted">{[g.reason && g.reason !== 'importada' ? g.reason.charAt(0).toUpperCase() + g.reason.slice(1) : null, plural(moves, 'jugada'), rival ? `nivel ${g.level}` : null, when(g.date)].filter(Boolean).join(' · ')}</p>
        {typeof g.accuracy === 'number' && <p className="hm-acc"><b>{Math.round(g.accuracy)}%</b> de precisión</p>}
        <div className="row">
          <Link to={`/analisis/${g.id}`} className="btn primary sm"><Eye size={15} />{g.analyzed ? 'Ver la revisión' : 'Revisar la partida'}</Link>
          {rival && <Link to="/jugar/independiente" className="btn sm"><RotateCcw size={15} />Jugar otra</Link>}
        </div>
      </div>
    </div>
  );
}

const BADGE: Record<string, { ico: typeof Award; color: string }> = {
  primer_paso: { ico: Footprints, color: '#2f7d4f' },
  diagnostico: { ico: Compass, color: '#0e7c86' },
  racha3: { ico: Flame, color: '#d4560f' },
  racha7: { ico: Flame, color: '#c8102e' },
  leccion1: { ico: GraduationCap, color: '#2b6cb0' },
  dominio5: { ico: Layers, color: '#6a4fb0' },
  dominio20: { ico: Castle, color: '#3d4b63' },
  partida1: { ico: Swords, color: '#8a5a1f' },
  victoria: { ico: Trophy, color: '#b8860b' },
  errores5: { ico: Wrench, color: '#0e7c86' },
  rush10: { ico: Timer, color: '#d4560f' },
  rush25: { ico: Eye, color: '#c8102e' },
  problemas50: { ico: Puzzle, color: '#6a4fb0' },
  problemas1200: { ico: Target, color: '#2b6cb0' },
  xp1000: { ico: Star, color: '#b8860b' },
};

/** Las medallas: de color las conseguidas, en gris y con candado las que faltan. */
export function Badges({ p }: { p: Progress }) {
  const all = Object.entries(ACHIEVEMENTS);
  const got = new Set(p.achievements);
  const list = [...all.filter(([id]) => got.has(id)), ...all.filter(([id]) => !got.has(id))];
  return (
    <ul className="hm-badges">
      {list.map(([id, a]) => {
        const b = BADGE[id] ?? { ico: Award, color: '#3d4b63' };
        const Ico = b.ico;
        const on = got.has(id);
        return (
          <li key={id} className={on ? 'got' : ''} style={{ ['--bc' as string]: b.color } as CSSProperties}>
            <span className="hm-badge" aria-hidden><Ico size={24} strokeWidth={2.1} />{!on && <span className="hm-badge-lock"><Lock size={11} strokeWidth={2.6} /></span>}</span>
            <span className="hm-badge-t">{a.title}<span className="sr-only">{on ? ' (conseguida)' : ' (pendiente)'}</span></span>
            <span className="hm-badge-d">{a.desc}</span>
          </li>
        );
      })}
    </ul>
  );
}
