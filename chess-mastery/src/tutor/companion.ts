/**
 * Vega: la compañera de ajedrez que habla contigo mientras juegas.
 *
 * Todo lo que Vega dice sobre la posición sale de hechos verificados (chess.js + motor).
 * Sus frases usan [[SAN]] para las jugadas: en pantalla se muestran en tu notación y en voz
 * alta se leen como palabras ("caballo a f3").
 * Las preguntas libres las responde Claude si está disponible (dentro de claude.ai o con el
 * servidor propio), siempre a partir de esos hechos y con las jugadas comprobadas después.
 */
import { Chess } from 'chess.js';
import { moveObjective, threatsAgainst, answerQuestion, type MoveVerdict } from './coach';
import { aiAvailable, askAi, buildFacts, type AiContext } from './llm';
import { sanitizeMoves } from './sanitize';
import { getSample } from './voice';
import type { Color, Notation } from '../chess/util';

export type Talk = 'poco' | 'normal' | 'mucho';
export type Mode = 'guiado' | 'semiguiado' | 'independiente';
export type Style = 'cercana' | 'tranquila' | 'entusiasta' | 'exigente' | 'divertida';
/** Nombre y carácter de la asistente: los elige el alumno en Configuración. */
export interface Persona { name: string; style: Style }
export const DEFAULT_PERSONA: Persona = { name: 'Vega', style: 'cercana' };

export const STYLE_INFO: Record<Style, { label: string; desc: string; prompt: string }> = {
  cercana: { label: 'Cercana', desc: 'Cálida, con algo de humor.', prompt: 'cálida, segura y cercana, con un toque de humor ligero; animas sin adular' },
  tranquila: { label: 'Tranquila', desc: 'Pausada y breve; transmite calma.', prompt: 'serena y pausada; frases cortas que transmiten calma y concentración' },
  entusiasta: { label: 'Entusiasta', desc: 'Celebra cada acierto.', prompt: 'muy entusiasta y motivadora; celebras los aciertos con energía, sin exagerar con los errores' },
  exigente: { label: 'Exigente', desc: 'Directa, como una entrenadora seria.', prompt: 'una entrenadora exigente y directa; vas al grano, elogias poco y pides precisión' },
  divertida: { label: 'Divertida', desc: 'Bromea, pero enseña igual.', prompt: 'divertida y bromista, con humor sano y juegos de palabras ajedrecísticos, sin dejar de enseñar' },
};

type Bank = Record<Style, string[]>;
const PRAISE_TOP: Bank = {
  cercana: ['[[$]]. Excelente.', 'Muy bien: [[$]].', 'Eso es, [[$]]. Precisa.'],
  tranquila: ['[[$]]. Muy bien.', 'Bien: [[$]].', '[[$]]. Precisa.'],
  entusiasta: ['¡[[$]]! ¡Excelente!', '¡Qué buena, [[$]]!', '¡Eso es! [[$]].'],
  exigente: ['[[$]]. Correcto.', '[[$]]. Es la jugada.', 'Bien. [[$]] era lo que pedía la posición.'],
  divertida: ['[[$]]. ¡Ni el motor lo haría mejor!', '[[$]]. Me quito el sombrero.', '[[$]]. Eso le va a doler al rival.'],
};
const PRAISE_OK: Bank = {
  cercana: ['Buena jugada, [[$]].', '[[$]], sólido.', 'Bien pensado.'],
  tranquila: ['[[$]]. Sólido.', 'Buena, [[$]].', 'Bien.'],
  entusiasta: ['¡Bien jugado, [[$]]!', '¡Buena! [[$]].', '¡Sólido, [[$]]!'],
  exigente: ['[[$]]. Aceptable.', '[[$]]. Bien, sigue así.', 'Correcto.'],
  divertida: ['[[$]]. Elegante, como corbata nueva.', '[[$]]. Sólida como una torre.', 'Bien jugado, [[$]].'],
};
const PRAISE_MEH: Bank = {
  cercana: ['[[$]] es razonable.', 'Correcto, aunque había algo más preciso.'],
  tranquila: ['[[$]]. Razonable.', 'Está bien, aunque había algo mejor.'],
  entusiasta: ['¡Vale! [[$]] es razonable.', 'Bien, aunque había algo aún mejor.'],
  exigente: ['[[$]] sirve, pero había algo más preciso.', 'Razonable. Busca más precisión.'],
  divertida: ['[[$]]. Aprobado raspando.', '[[$]]. Funciona, aunque no es la jugada de tu vida.'],
};
const ERR_BIG: Bank = {
  cercana: ['Uy. Eso es un error grave.', 'Alto. Esa jugada sale cara.'],
  tranquila: ['Espera. Esa jugada es un error grave.', 'Con calma: eso pierde mucho.'],
  entusiasta: ['¡Uy, uy! Eso es un error grave.', '¡Alto ahí! Esa sale cara.'],
  exigente: ['No. Eso es un error grave.', 'Error grave. Revisa antes de mover.'],
  divertida: ['¡Houston, tenemos un problema!', 'Ay, ay, ay... esa jugada viene con regalo para el rival.'],
};
const ERR: Bank = {
  cercana: ['Hmm, eso es un error.', 'Ojo, esa jugada tiene un problema.'],
  tranquila: ['Hmm. Esa jugada tiene un problema.', 'Mira bien: eso es un error.'],
  entusiasta: ['¡Ups! Eso es un error.', '¡Ojo! Esa jugada tiene un problema.'],
  exigente: ['Error.', 'Eso es un error. Tenías algo mejor.'],
  divertida: ['Mmm, esa jugada tiene trampa... para ti.', 'Ups. El rival te lo agradece.'],
};
const ERR_SMALL: Bank = {
  cercana: ['Una pequeña imprecisión.', 'Se puede mejorar.'],
  tranquila: ['Una pequeña imprecisión.', 'Casi; se podía mejorar.'],
  entusiasta: ['¡Casi! Una pequeña imprecisión.', 'Se puede mejorar, ¡tú puedes!'],
  exigente: ['Imprecisión.', 'Poco precisa.'],
  divertida: ['Casi, casi. Una imprecisión de nada.', 'Mmm, un pelín imprecisa.'],
};
const MATE: Bank = {
  cercana: ['Jaque mate. Impecable.', 'Mate. Así se cierra una partida.', 'Jaque mate. Bien calculado.'],
  tranquila: ['Jaque mate. Bien hecho.', 'Mate. Partida terminada.'],
  entusiasta: ['¡JAQUE MATE! ¡Increíble!', '¡Mate! ¡Qué manera de cerrar!'],
  exigente: ['Mate. Así se termina.', 'Jaque mate. Correcto.'],
  divertida: ['¡Jaque mate! El rey rival pide la cuenta.', 'Mate. Que alguien le traiga una silla al rey.'],
};
const CLOSE: Bank = {
  cercana: ['¿Empezamos?', 'Vamos allá.', 'Cuando quieras.'],
  tranquila: ['Respira y empecemos.', 'Con calma. Cuando quieras.'],
  entusiasta: ['¡Vamos a por ello!', '¡A jugar!'],
  exigente: ['Concéntrate. Empezamos.', 'Sin prisa, pero sin errores.'],
  divertida: ['Que tiemblen los peones.', 'Prometo no hacer chistes malos... muchos.'],
};
const fill = (bank: Bank, st: Style, san: string, rnd?: () => number) => pick(bank[st] ?? bank.cercana, rnd).replace('$', san);

const PIECE: Record<string, string> = { p: 'peón', n: 'caballo', b: 'alfil', r: 'torre', q: 'dama', k: 'rey' };
const pick = <T,>(xs: T[], rnd: () => number = Math.random): T => xs[Math.floor(rnd() * xs.length) % xs.length];
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const side = (c: Color) => (c === 'w' ? 'las blancas' : 'las negras');

export function greeting(name: string, me: Color, mode: Mode, rnd?: () => number, persona: Persona = DEFAULT_PERSONA): string {
  const hi = name ? `Hola, ${name}.` : 'Hola.';
  const role = mode === 'independiente'
    ? 'En esta partida juegas sin ayudas: no te daré pistas sobre la posición, pero puedes dictarme tus jugadas.'
    : 'Estaré atenta a cada jugada. Pregúntame lo que quieras, por escrito o con el micrófono, y también puedes dictarme tus jugadas.';
  return `${hi} Soy ${cleanName(persona.name)}. Juegas con ${side(me)}. ${role} ${pick(CLOSE[persona.style] ?? CLOSE.cercana, rnd)}`;
}

/** Comentario tras tu jugada, a partir del veredicto del motor. null = mejor callar. */
export function reactToMyMove(v: MoveVerdict, san: string, fenBefore: string, talk: Talk, mode: Mode, rnd?: () => number, persona: Persona = DEFAULT_PERSONA): string | null {
  const st = persona.style;
  if (v.facts?.isMate) return `[[${san}]]. ${fill(MATE, st, san, rnd)}`;
  if (v.acceptable) {
    if (talk === 'poco' && v.cls !== 'excelente') return null;
    if (talk === 'normal' && v.cls === 'razonable' && (rnd ?? Math.random)() < 0.6) return null;
    const goals = moveObjective(fenBefore, san);
    const why = goals.length ? ` ${cap(goals[0])}.` : '';
    if (v.cls === 'excelente') return `${fill(PRAISE_TOP, st, san, rnd)}${why}`;
    if (v.cls === 'buena') return `${fill(PRAISE_OK, st, san, rnd)}${why}`;
    return `${fill(PRAISE_MEH, st, san, rnd)}${why}`;
  }
  const f = v.facts;
  let reason = '';
  if (f?.allowsMate.length) reason = `Cuidado: permite mate con [[${f.allowsMate[0]}]].`;
  else if (f && f.lossOnSquare > 0) reason = `Tu ${PIECE[f.piece]} en ${f.to} se puede perder.`;
  else if (f?.newlyHanging.length) reason = `Deja tu ${PIECE[f.newlyHanging[0].type]} de ${f.newlyHanging[0].square} sin defensa.`;
  else if (f?.stillHanging.length) reason = `Tu ${PIECE[f.stillHanging[0].type]} de ${f.stillHanging[0].square} seguía atacada.`;
  else if (v.refutation?.length) reason = `Mira qué pasa tras [[${v.refutation[0]}]].`;
  const head = fill(v.cls === 'error grave' ? ERR_BIG : v.cls === 'error' ? ERR : ERR_SMALL, st, san, rnd);
  const tail = mode === 'guiado' ? ' ¿Quieres intentar otra?' : '';
  return `${head} ${reason}${tail}`.trim();
}

/** Comentario tras la jugada del rival. En modo independiente no da pistas sobre amenazas. */
export function reactToOpponent(fenBefore: string, san: string, fenAfter: string, me: Color, talk: Talk, mode: Mode, rnd?: () => number): string | null {
  const opp = me === 'w' ? 'b' : 'w';
  const c = new Chess(fenAfter);
  if (c.isGameOver()) return null; // lo comenta gameOverLine
  const check = san.includes('+');
  if (mode === 'independiente') {
    if (talk === 'poco') return null;
    return check ? `${cap(side(opp))} juegan [[${san}]]. Jaque.` : talk === 'mucho' ? `${cap(side(opp))} juegan [[${san}]]. Te toca.` : null;
  }
  const t = threatsAgainst(fenAfter, me);
  const alerts: string[] = [];
  if (check) alerts.push('Te da jaque: primero, atiende al rey.');
  else if (t.mates.length) alerts.push('¡Atención! Te amenaza con mate.');
  else if (t.hanging.length) {
    const h = t.hanging[0];
    alerts.push(`Tu ${PIECE[h.type]} de ${h.square} está en peligro.`);
  }
  const goals = moveObjective(fenBefore, san);
  if (!alerts.length && talk === 'poco') return null;
  if (!alerts.length && talk === 'normal' && !goals.length && (rnd ?? Math.random)() < 0.5) return null;
  const what = goals.length ? `: ${goals.slice(0, talk === 'mucho' ? 2 : 1).join(' y ')}` : '';
  const ask = !alerts.length && talk === 'mucho' ? ` ${pick(['¿Qué quiere hacer ahora?', '¿Qué cambió en el tablero?', 'Tu turno.'], rnd)}` : '';
  return `${cap(side(opp))} juegan [[${san}]]${what}. ${alerts.join(' ')}${ask}`.replace(/\s+/g, ' ').trim();
}

export function gameOverLine(won: boolean, draw: boolean, reason: string, persona: Persona = DEFAULT_PERSONA): string {
  const st = persona.style;
  if (won) {
    const head = st === 'entusiasta' ? `¡¡Ganaste por ${reason}!! ¡Qué partidaza!` : st === 'exigente' ? `Victoria por ${reason}. Bien.` : st === 'divertida' ? `¡Ganaste por ${reason}! El rival ya está buscando otro deporte.` : `¡Ganaste por ${reason}! Bien hecho.`;
    return `${head} Cuando quieras, analizamos la partida juntas para ver qué se puede pulir.`;
  }
  if (draw) return `Tablas por ${reason}. Una partida trabajada. Vamos a revisarla: ahí están las lecciones.`;
  const head = st === 'exigente' ? `Derrota por ${reason}.` : st === 'divertida' ? `Esta vez ganó el rival por ${reason}. Hasta los grandes maestros pierden… muchas veces.` : `Esta vez no salió: ${reason}.`;
  return `${head} No pasa nada; analicemos la partida y convertimos los errores en ejercicios.`;
}

// ---------------------------------------------------------------------------
// Preguntas libres

/** El nombre lo escribe el alumno: solo letras, números y espacios, y corto. */
export const cleanName = (n: string) => n.replace(/[^\p{L}\p{N} .'-]/gu, '').trim().slice(0, 20) || 'Vega';
const personaPrompt = (p: Persona) => `Eres ${cleanName(p.name)}, la compañera de ajedrez que habla en voz alta con un alumno hispanohablante mientras juega una partida contra la computadora.
Personalidad: ${(STYLE_INFO[p.style] ?? STYLE_INFO.cercana).prompt}.
Tus respuestas se LEEN EN VOZ ALTA: 1 a 3 frases, máximo 55 palabras, sin listas, sin títulos, sin markdown.

REGLAS ESTRICTAS:
1. Usa SOLO los HECHOS que te da la aplicación (posición FEN, jugadas legales, análisis del motor, hechos tácticos). No inventes evaluaciones ni variantes.
2. Escribe cada jugada entre dobles corchetes en SAN inglés: [[Nf3]], [[exd5]], [[O-O]]. Solo jugadas de "jugadas_legales", de las variantes del motor o del historial.
3. Enseña a pensar: prefiere pistas y preguntas a dar la jugada exacta, salvo que el alumno pida la solución explícitamente.
4. No llames error a una jugada que el motor considere razonable (pérdida menor de 0,8 peones).
5. Si la pregunta no es de ajedrez, responde con una frase amable y vuelve a la partida.`;

export interface CompanionTurn { who: 'tu' | 'vega'; text: string }
export interface CompanionAnswer { text: string; source: 'claude' | 'servidor' | 'offline'; note?: string }

let claudeRefused = false;

export async function askCompanion(question: string, ctx: AiContext & { mode: Mode; notation: Notation; lastFen?: string | null; lastSan?: string | null }, chat: CompanionTurn[], useAi: boolean, persona: Persona = DEFAULT_PERSONA): Promise<CompanionAnswer> {
  if (ctx.mode === 'independiente') {
    return { text: 'En el modo independiente no te doy pistas sobre la posición: es tu partida. Al terminar la analizamos juntas.', source: 'offline' };
  }
  if (useAi && !claudeRefused) {
    const sample = await getSample();
    if (sample) {
      try {
        const facts = await buildFacts(ctx);
        const hist = chat.slice(-6).map((t) => ({ role: t.who === 'tu' ? 'user' as const : 'assistant' as const, content: t.text.slice(0, 600) }));
        while (hist.length && hist[0].role !== 'user') hist.shift();
        const body = `${personaPrompt(persona)}\n\nHECHOS VERIFICADOS:\n${JSON.stringify({
          fen: facts.fen, turno: facts.turn, color_alumno: facts.me, modo: ctx.mode,
          jugadas_legales: facts.legal, historial: facts.history, motor: facts.engineLines,
          evaluacion: facts.evalText, hechos: facts.facts, conceptos_debiles: facts.weakConcepts,
        })}\n\nEL ALUMNO DICE:\n${question.slice(0, 600)}`;
        const r = await sample([...hist, { role: 'user', content: body }], { modelTier: 'quick', cache: false });
        const clean = sanitizeMoves(String(r.text ?? '').trim(), { fen: facts.fen, history: facts.history, engineLines: facts.engineLines });
        return { text: clean.text || 'Mmm, no tengo una respuesta clara. Pregúntamelo de otra forma.', source: 'claude', note: clean.removed.length ? 'Quité jugadas que no pude verificar con el motor.' : undefined };
      } catch (e) {
        const code = (e as { code?: string })?.code;
        if (code === 'not_granted') claudeRefused = true;
        const note = code === 'rate_limited' ? 'Claude está ocupado ahora; te respondo con mi modo sin conexión.' : code === 'not_granted' ? 'No tengo permiso para consultar a Claude; uso mi modo sin conexión.' : 'Claude no respondió; uso mi modo sin conexión.';
        return { ...(await offline(question, ctx)), note };
      }
    }
    if (await aiAvailable()) {
      try {
        const r = await askAi(question, ctx, chat.map((t) => ({ role: t.who === 'tu' ? 'user' : 'coach', text: t.text })));
        return { text: r.text, source: 'servidor', note: r.removed.length ? 'Quité jugadas que no pude verificar con el motor.' : undefined };
      } catch { /* sigue en modo offline */ }
    }
  }
  return offline(question, ctx);
}

async function offline(question: string, ctx: AiContext & { notation: Notation; lastFen?: string | null; lastSan?: string | null }): Promise<CompanionAnswer> {
  const msgs = await answerQuestion(question, { fen: ctx.fen, me: ctx.me, lastFen: ctx.lastFen, lastSan: ctx.lastSan, notation: 'en' });
  // las respuestas offline usan notación inglesa: se marcan como [[SAN]] para mostrarlas y leerlas bien
  const text = msgs.map((m) => m.text).join(' ');
  return { text: markSans(text), source: 'offline' };
}

/** Envuelve en [[ ]] las jugadas de pieza escritas sueltas (texto propio, ya verificado por el motor). */
export function markSans(text: string): string {
  return text.replace(/(^|[^[\w])((?:O-O(?:-O)?|[KQRBN][a-h]?[1-8]?x?[a-h][1-8](?:=[QRBN])?)[+#]?)/g, (_m, pre: string, s: string) => `${pre}[[${s}]]`);
}
