/**
 * Rivales con personalidad: cada nivel de la computadora tiene un nombre, un
 * estilo de juego y frases propias. El estilo no regala nada: solo cambia el orden
 * de preferencia entre jugadas de valor parecido (por ejemplo, el agresivo elige la
 * captura o el jaque cuando valen casi lo mismo que una jugada tranquila).
 * Los personajes son inventados.
 */
import { Chess, type Move } from 'chess.js';

export type Style = 'impulsivo' | 'agresivo' | 'solido' | 'atacante' | 'posicional' | 'tactico' | 'clasico' | 'preciso' | 'motor';

export const STYLE_INFO: Record<Style, { label: string; desc: string }> = {
  impulsivo: { label: 'Impulsivo', desc: 'Mueve rápido y a veces deja piezas sin defender.' },
  agresivo: { label: 'Agresivo', desc: 'Le encantan los jaques y las capturas.' },
  solido: { label: 'Sólido', desc: 'Enroca pronto, cambia piezas y evita riesgos.' },
  atacante: { label: 'Atacante', desc: 'Lleva sus piezas y peones hacia tu rey.' },
  posicional: { label: 'Posicional', desc: 'Mejora sus piezas con paciencia y controla el centro.' },
  tactico: { label: 'Táctico', desc: 'Busca combinaciones: capturas, jaques y amenazas.' },
  clasico: { label: 'Clásico', desc: 'Centro, desarrollo, enroque; y un final bien jugado.' },
  preciso: { label: 'Preciso', desc: 'Casi no se equivoca y castiga cada error.' },
  motor: { label: 'Motor', desc: 'Stockfish a plena fuerza: sin estilo, solo la mejor jugada.' },
};

export interface Persona { level: number; name: string; style: Style; color: string; piece: string; bio: string; hello: string[] }

export const PERSONAS: Persona[] = [
  { level: 1, name: 'Tito', style: 'impulsivo', color: '#6b9e4f', piece: 'P', bio: 'Acaba de aprender a mover las piezas y juega por diversión.', hello: ['¡Hola! Yo muevo rápido, ¿eh?', '¡A jugar! Todavía me confundo con el caballo.'] },
  { level: 2, name: 'Marga', style: 'agresivo', color: '#d0682a', piece: 'Q', bio: 'Juega en el club del barrio; si puede dar jaque, lo da.', hello: ['Te aviso: me encantan los jaques.', '¿Lista la defensa? Voy a por todo.'] },
  { level: 3, name: 'Don Ramón', style: 'solido', color: '#7a6a58', piece: 'R', bio: 'Lleva cuarenta años jugando en la plaza. Tranquilo y sin prisas.', hello: ['Buenas. Despacito y buena letra.', 'Una partida tranquila, como debe ser.'] },
  { level: 4, name: 'Lucía', style: 'atacante', color: '#b8325a', piece: 'N', bio: 'Estudiante de ingeniería; ataca al rey desde la primera jugada.', hello: ['Cuida a tu rey: va a estar ocupado.', 'Hoy me apetece atacar.'] },
  { level: 5, name: 'Bruno', style: 'posicional', color: '#3f6fa8', piece: 'B', bio: 'Profesor de música. Le gustan las posiciones bien ordenadas.', hello: ['Sin prisa. Cada pieza en su sitio.', 'Una buena estructura gana partidas.'] },
  { level: 6, name: 'Inés', style: 'tactico', color: '#6a4fb0', piece: 'N', bio: 'Resuelve problemas cada mañana; ve las combinaciones al vuelo.', hello: ['¿Una combinación? Siempre hay una.', 'Atento a las horquillas.'] },
  { level: 7, name: 'Profesor Ortega', style: 'clasico', color: '#2f5d50', piece: 'K', bio: 'Entrenador de juveniles. Juega como enseña: limpio y clásico.', hello: ['Centro, desarrollo y enroque. Veamos qué aprendiste.', 'Juega con un plan y no tendrás problemas.'] },
  { level: 8, name: 'Valentina', style: 'atacante', color: '#c8102e', piece: 'Q', bio: 'Campeona regional. Ataca con precisión y no perdona.', hello: ['Que sea una buena partida.', 'No me gusta empatar.'] },
  { level: 9, name: 'Andrés', style: 'preciso', color: '#1f2a44', piece: 'K', bio: 'Maestro de club, frío como el hielo. Cada jugada, la mejor posible.', hello: ['Adelante.', 'Cuando quieras.'] },
  { level: 10, name: 'Stockfish', style: 'motor', color: '#111111', piece: 'K', bio: 'El motor de ajedrez a plena fuerza. Para medir cuánto aguantas.', hello: ['Motor listo. Profundidad máxima.'] },
];

export const personaOf = (level: number) => PERSONAS[Math.max(0, Math.min(PERSONAS.length - 1, level - 1))];

const VAL: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

/** Bonificación de estilo (en centipeones) para una jugada; positiva = le gusta. */
export function styleBonus(fen: string, m: Move, style: Style): number {
  const c = new Chess(fen);
  const isCapture = !!m.captured;
  c.move(m);
  const check = c.inCheck();
  const forward = m.color === 'w' ? Number(m.to[1]) - Number(m.from[1]) : Number(m.from[1]) - Number(m.to[1]);
  const enemyKing = (() => { for (const row of c.board()) for (const sq of row) if (sq && sq.type === 'k' && sq.color !== m.color) return sq.square; return null; })();
  const dist = (a: string, b: string) => Math.max(Math.abs(a.charCodeAt(0) - b.charCodeAt(0)), Math.abs(Number(a[1]) - Number(b[1])));
  const nearKing = enemyKing ? Math.max(0, 4 - dist(m.to, enemyKing)) : 0;
  const castle = m.flags.includes('k') || m.flags.includes('q');
  const center = ['d4', 'e4', 'd5', 'e5', 'c4', 'c5', 'f4', 'f5'].includes(m.to) ? 1 : 0;
  const trade = isCapture && VAL[m.captured!] === VAL[m.piece] && m.piece !== 'p';
  switch (style) {
    case 'impulsivo': return (isCapture ? 25 : 0) + (check ? 25 : 0) + (forward > 0 ? 8 : 0);
    case 'agresivo': return (check ? 40 : 0) + (isCapture ? 25 : 0);
    case 'tactico': return (check ? 25 : 0) + (isCapture ? 25 : 0) + (m.promotion ? 20 : 0);
    case 'atacante': return nearKing * 10 + (check ? 20 : 0) + (m.piece === 'p' && forward > 0 && 'fgh'.includes(m.to[0]) ? 10 : 0);
    case 'solido': return (castle ? 45 : 0) + (trade ? 20 : 0) - (check ? 5 : 0);
    case 'posicional': return center * 15 + (castle ? 25 : 0) + (m.piece === 'n' || m.piece === 'b' ? 6 : 0);
    case 'clasico': return center * 12 + (castle ? 35 : 0) + (forward > 0 && (m.piece === 'n' || m.piece === 'b') && (m.from[1] === '1' || m.from[1] === '8') ? 12 : 0);
    default: return 0;
  }
}

export type RivalEvent = 'hello' | 'capture' | 'check' | 'lostPiece' | 'win' | 'lose' | 'draw';

const LINES: Record<Style, Partial<Record<RivalEvent, string[]>>> = {
  impulsivo: { capture: ['¡Me la como!', '¡Ñam!'], check: ['¡Jaque! ¿Eso se puede?'], lostPiece: ['Uy, esa no la vi…', '¡Ay! ¿Por qué hice eso?'], win: ['¡Gané! ¡No me lo creo!'], lose: ['¡Bien jugado! La próxima te gano.'], draw: ['¿Tablas? ¡Vale!'] },
  agresivo: { capture: ['Una menos.', '¡Fuera!'], check: ['¡Jaque!', 'Jaque, y vienen más.'], lostPiece: ['Bah, era para abrir líneas.'], win: ['¡Te lo dije: a por todo!'], lose: ['Me pasé de valiente. Bien jugado.'], draw: ['Tablas… no es lo mío.'] },
  solido: { capture: ['Cambiamos, que así está más tranquilo.'], check: ['Un jaque, sin prisa.'], lostPiece: ['Hmm. Eso me pasa por despistarme.'], win: ['Despacito se llega lejos.'], lose: ['Muy bien jugado. Así se hace.'], draw: ['Tablas justas.'] },
  atacante: { capture: ['Un defensor menos.'], check: ['¡Jaque! Tu rey está incómodo.'], lostPiece: ['El ataque lo vale.'], win: ['El ataque llegó.'], lose: ['Defendiste muy bien. Enhorabuena.'], draw: ['Te escapaste por poco.'] },
  posicional: { capture: ['Una pieza mejor que la tuya.'], check: ['Jaque. Pero lo importante es la estructura.'], lostPiece: ['Error mío. Lo compensaré.'], win: ['Pieza a pieza.'], lose: ['Tu plan fue mejor. Bien.'], draw: ['Posición equilibrada: tablas.'] },
  tactico: { capture: ['¿Viste la combinación?'], check: ['Jaque… y fíjate en lo que viene.'], lostPiece: ['Ah, tu golpe era mejor que el mío.'], win: ['Las combinaciones no mienten.'], lose: ['Muy buena táctica. Me ganaste.'], draw: ['Tablas. Buena defensa.'] },
  clasico: { capture: ['Material es material.'], check: ['Jaque. Revisa tus casillas de escape.'], lostPiece: ['Buen castigo: eso es lo que enseño.'], win: ['Repasa la partida: aprenderás mucho.'], lose: ['Excelente. Así se juega.'], draw: ['Tablas. Partida correcta.'] },
  preciso: { capture: ['Gracias.'], check: ['Jaque.'], lostPiece: ['Bien visto.'], win: ['Buena partida.'], lose: ['Bien jugado. De verdad.'], draw: ['Tablas.'] },
  motor: { win: ['Partida terminada.'], lose: ['Resultado inesperado. Enhorabuena.'], draw: ['Tablas.'] },
};

/** Una frase del rival para el momento, o null si ese personaje no comenta. */
export function rivalLine(p: Persona, ev: RivalEvent, rnd: () => number = Math.random): string | null {
  const opts = ev === 'hello' ? p.hello : LINES[p.style][ev];
  if (!opts?.length) return null;
  return opts[Math.floor(rnd() * opts.length)];
}

export const pieceValue = (t: string) => VAL[t] ?? 0;
