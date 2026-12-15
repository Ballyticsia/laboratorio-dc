// Profesor personal: modo dinámico (Claude vía servidor propio) y modo educativo sin IA (reglas + contenido preprogramado).

import type { Progress } from '../types';
import type { TutorContext } from '../store';
import { lessonById } from '../data/lessons';
import { findTerm, GLOSSARY } from '../data/glossary';
import { COMMAND_DOCS } from './terminal/manpages';
import { explainLine } from './terminal/shell';
import { SKILLS } from '../data/curriculum';
import { needsReinforcement } from './adaptive';

export interface ChatMsg { role: 'user' | 'assistant'; content: string; source?: 'ia' | 'preprogramado' | 'error' }

export async function tutorHealth(): Promise<{ ai: boolean; model?: string; reason?: string }> {
  try {
    const r = await fetch('/api/health', { headers: { accept: 'application/json' } });
    if (!r.ok) return { ai: false, reason: 'El servidor del tutor no respondió.' };
    const j = await r.json();
    return { ai: !!j.ai, model: j.model, reason: j.ai ? undefined : j.reason };
  } catch {
    return { ai: false, reason: 'La aplicación se está sirviendo sin el servidor del tutor (por ejemplo, solo archivos estáticos).' };
  }
}

/** Resumen compacto del contexto del estudiante para el tutor dinámico. */
export function buildContext(ctx: TutorContext, p: Progress): string {
  const lesson = ctx.lessonId ? lessonById(ctx.lessonId) : undefined;
  const lines: string[] = [];
  lines.push(`Ruta actual: ${ctx.route}`);
  if (lesson) lines.push(`Lección: "${lesson.title}" (fase ${lesson.phase}). Resumen: ${lesson.summary}`);
  if (ctx.section) lines.push(`Sección visible: ${ctx.section}`);
  if (ctx.exercise) lines.push(`Ejercicio actual (${ctx.exercise.type}): ${ctx.exercise.prompt}\nPistas ya mostradas: ${ctx.exercise.hintsShown}/${ctx.exercise.hints.length}`);
  if (ctx.code) lines.push(`Código actual del estudiante:\n${ctx.code.slice(0, 3000)}`);
  if (ctx.lastError) lines.push(`Último error visto: ${ctx.lastError.slice(0, 800)}`);
  if (ctx.terminalHistory?.length) lines.push(`Últimos comandos en la terminal simulada:\n${ctx.terminalHistory.join('\n')}`);
  const mastery = SKILLS.map((s) => `${s.name}: ${Math.round((p.skills[s.id]?.mastery ?? 0) * 100)}%${needsReinforcement(p.skills[s.id]) ? ' (necesita refuerzo)' : ''}`).join('; ');
  lines.push(`Dominio por habilidad: ${mastery}`);
  const recentErrors = p.errors.slice(-5).map((e) => `[${e.skill}] ${e.diagnosis}`).join(' | ');
  if (recentErrors) lines.push(`Errores recientes: ${recentErrors.slice(0, 1200)}`);
  return lines.join('\n');
}

export async function askDynamicTutor(messages: ChatMsg[], context: string, mode: 'normal' | 'cero' | 'tecnico', onDelta: (t: string) => void): Promise<void> {
  const r = await fetch('/api/tutor', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ mode, context, messages: messages.filter((m) => m.source !== 'error').slice(-12).map((m) => ({ role: m.role, content: m.content.slice(0, 4000) })) }),
  });
  if (!r.ok || !r.body) {
    let msg = `El tutor dinámico no está disponible (HTTP ${r.status}).`;
    try { const j = await r.json(); if (j.error) msg = j.error; } catch { /* sin cuerpo JSON */ }
    throw new Error(msg);
  }
  const reader = r.body.getReader();
  const dec = new TextDecoder();
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    onDelta(dec.decode(value, { stream: true }));
  }
}

// ---------- Modo educativo sin IA ----------

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

function terminalErrorHelp(err: string): string | null {
  if (/orden no encontrada/.test(err)) return 'La shell no encontró un programa con ese nombre. Revisa la ortografía y las mayúsculas (Linux las distingue). Si el mensaje sugiere "¿Quisiste decir…?", compara letra por letra. Escribe help para ver los comandos del simulador.';
  if (/No existe el archivo o el directorio/.test(err)) return 'La ruta no existe desde donde estás. Haz dos preguntas: ¿dónde estoy? (pwd) y ¿qué hay aquí? (ls). Recuerda: una ruta relativa depende de tu carpeta actual; una absoluta empieza con /.';
  if (/Permiso denegado/.test(err)) return 'Tu usuario no tiene el permiso necesario (lectura, escritura o ejecución) sobre ese archivo o carpeta. Mira los permisos con ls -l. No es un error que haya que "forzar": muchas veces es la protección funcionando (por ejemplo, /etc/shadow solo lo lee root).';
  if (/Es un directorio/.test(err)) return 'Usaste una carpeta donde el comando esperaba un archivo. Por ejemplo, cat no puede mostrar una carpeta: usa ls para ver su contenido.';
  if (/No es un directorio/.test(err)) return 'cd solo entra a carpetas. Lo que escribiste es un archivo.';
  if (/comilla/.test(err)) return 'Abriste comillas y no las cerraste. Cada " o \' necesita su pareja.';
  if (/opción no válida/.test(err)) return 'El comando no reconoce esa opción. Revisa sus opciones con man <comando>.';
  return null;
}

export function offlineAnswer(question: string, ctx: TutorContext, p: Progress, mode: 'normal' | 'cero' | 'tecnico'): string {
  const q = norm(question);
  const lesson = ctx.lessonId ? lessonById(ctx.lessonId) : undefined;

  if (mode === 'cero' || /desde cero|mas simple|no entiendo nada|explicamelo/.test(q)) {
    if (lesson) return `**Explicación desde cero — ${lesson.title}**\n\n${lesson.simple}\n\nSi aún no queda claro, revisa la sección «5. Analogía cotidiana» de la lección y dime qué palabra concreta te confunde: la buscamos en el glosario.`;
  }
  if (mode === 'tecnico' || /tecnicamente|en profundidad|por dentro|internamente/.test(q)) {
    if (lesson) return `**Explicación técnica — ${lesson.title}**\n\n${lesson.deep}`;
  }

  // Ejercicio actual: pistas progresivas sin dar la solución
  if (ctx.exercise && /pista|ayuda|no entiendo este ejercicio|equivocad|mal|por que mi respuesta|no me sale/.test(q)) {
    const ex = ctx.exercise;
    const lastErr = [...p.errors].reverse().find((e) => e.exerciseId === ex.id);
    const next = ex.hints[Math.min(ex.hintsShown, ex.hints.length - 1)];
    let s = '';
    if (lastErr && /equivocad|mal|por que mi respuesta/.test(q)) s += `**Sobre tu último intento:** ${lastErr.diagnosis}\n\n`;
    s += `**Razonemos juntos (sin darte la respuesta):**\n- ¿Qué te pide exactamente el ejercicio? Reescríbelo con tus palabras.\n- ¿Qué concepto de la lección se aplica aquí?\n`;
    if (next) s += `\n**Pista:** ${next}`;
    s += '\n\nSi después de las pistas sigue sin salir, usa «Ver la explicación completa» y luego vuelve a intentarlo: el ejercicio regresará en tu repaso.';
    return s;
  }

  // Errores recientes
  if (ctx.lastError && /error|por que aparece|falla|no funciona/.test(q)) {
    const t = terminalErrorHelp(ctx.lastError);
    if (t) return `**Tu último error:** \`${ctx.lastError.split('\n')[0]}\`\n\n${t}`;
    const m = ctx.lastError.match(/^(\w+Error|ErrorSQL|TiempoExcedido)/);
    if (m) return `**Tu último error:** \`${ctx.lastError.slice(0, 200)}\`\n\nLee la última línea del error: dice el **tipo** (${m[1]}) y normalmente la **línea**. Debajo del editor aparece una explicación del tipo de error. Pregúntate: ¿qué valor tenía cada variable en esa línea? Puedes agregar print() temporales para verlo.`;
  }

  // Comandos
  const backtick = question.match(/`([^`]+)`/);
  if (backtick) return '```\n' + explainLine(backtick[1]) + '```';
  const cmd = Object.keys(COMMAND_DOCS).find((c) => new RegExp(`(^|\\s)${c}(\\s|$|\\?|,)`).test(q));
  if (cmd && /comando|significa|hace|sirve|para que|como uso|que es/.test(q)) {
    const d = COMMAND_DOCS[cmd];
    return `**${d.name}** — ${d.summary}\n\nSignificado del nombre: ${d.meaning}\nUso: \`${d.usage}\`\n${d.options ? '\nOpciones:\n' + Object.entries(d.options).map(([k, v]) => `- \`${k}\`: ${v}`).join('\n') + '\n' : ''}\nEjemplos:\n${d.examples.map((e) => `- \`${e}\``).join('\n')}${d.security ? `\n\n**En ciberseguridad:** ${d.security}` : ''}\n\nTip: en la terminal simulada escribe \`explain ${d.examples[0]}\` para ver cada parte.`;
  }

  // Glosario
  const term = GLOSSARY.find((g) => [g.term, ...g.aliases].some((t) => q.includes(norm(t)) && t.length > 2));
  if (term && /que es|que significa|definicion|explica|diferencia|para que/.test(q)) {
    return `**${term.term}**\n\n**En simple:** ${term.simple}\n\n**Definición profesional:** ${term.pro}\n\n**Analogía:** ${term.analogy}\n\n**Ejemplo:** ${term.example}\n\n**En ciberseguridad:** ${term.security}`;
  }

  if (/que me falta|conocimientos|prerrequisit|no estoy listo|antes de esto/.test(q)) {
    if (lesson) {
      const req = lesson.requires.map((id) => { const s = SKILLS.find((x) => x.id === id); const m = Math.round((p.skills[id]?.mastery ?? 0) * 100); return `- ${s?.name ?? id}: dominio ${m}%${m < 60 ? ' → conviene reforzarlo' : ' ✓'}`; });
      return `Para **${lesson.title}** se necesita:\n${req.join('\n') || '- Nada: es un punto de partida.'}\n\nEl dominio se calcula con tus intentos reales (las pistas cuentan menos que un acierto sin ayuda).`;
    }
    const weak = SKILLS.filter((s) => needsReinforcement(p.skills[s.id]));
    return weak.length ? `Conceptos con errores recientes repetidos: ${weak.map((w) => w.name).join(', ')}. Revisa «Mis errores» y la sección de refuerzo.` : 'No veo conceptos con errores repetidos. Revisa «Mi ruta de aprendizaje» para ver qué sigue.';
  }

  if (/registro|log|observar/.test(q)) {
    return 'Para leer registros con método:\n1. **Delimita el tiempo**: ¿cuándo empezó lo raro?\n2. **Agrupa por origen**: ¿qué IP o usuario aparece repetido?\n3. **Busca transiciones**: muchos "Failed" seguidos de un "Accepted" desde el mismo origen es una señal clásica.\n4. **Sigue la cronología** después del acceso: comandos, archivos, conexiones.\n5. **No afirmes lo que no ves**: si un registro no lo muestra, es una hipótesis, no un hecho.';
  }

  return `Estoy en **modo educativo sin IA**: respondo con explicaciones preprogramadas. Puedo ayudarte con:\n- «¿Qué significa el comando ls?» o escribe un comando entre \`comillas invertidas\`.\n- «¿Qué es una dirección IP?» (términos del glosario).\n- «Dame una pista» o «¿Por qué mi respuesta está equivocada?» mientras haces un ejercicio.\n- «¿Por qué aparece este error?» después de un error en la terminal o el editor.\n- «¿Qué conocimientos me faltan?»\n- Los botones «Explícamelo desde cero» y «Quiero entenderlo técnicamente».\n\nPara preguntas abiertas, configura el tutor dinámico (ver README: variable ANTHROPIC_API_KEY en el servidor).`;
}

export { findTerm };
