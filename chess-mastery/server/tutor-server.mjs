/**
 * Backend opcional del profesor con IA (Claude).
 *
 * - La credencial se lee del entorno (ANTHROPIC_API_KEY o `ant auth login`); nunca llega al navegador.
 * - El cliente envía hechos VERIFICADOS (posición, jugadas legales, análisis del motor).
 * - Claude debe escribir cada jugada como [[SAN]]; el servidor comprueba con chess.js que cada una
 *   sea legal o forme parte de una variante del motor. Lo que no se pueda verificar se elimina.
 *
 * Uso:  ANTHROPIC_API_KEY=... npm run server   (escucha en http://localhost:8787)
 * Sin credenciales, /api/health responde { ai: false } y la app usa el profesor offline.
 */
import http from 'node:http';
import Anthropic from '@anthropic-ai/sdk';
import { Chess } from 'chess.js';

const PORT = Number(process.env.PORT || 8787);
const MODEL = process.env.TUTOR_MODEL || 'claude-opus-5-5';

let client = null;
try {
  client = new Anthropic();
} catch (e) {
  console.warn('[tutor] Sin credenciales de Anthropic: el profesor con IA queda desactivado.', e.message);
}

const SYSTEM = `Eres el profesor personal de ajedrez de un alumno hispanohablante que sabe mover las piezas pero aún no sabe pensar como jugador.
Actúas como un entrenador humano paciente y exigente.

REGLAS ESTRICTAS (no negociables):
1. Solo puedes basarte en los HECHOS que te entrega la aplicación (posición FEN, jugadas legales, análisis del motor, hechos tácticos). No inventes evaluaciones, variantes ni jugadas.
2. Escribe SIEMPRE cada jugada entre dobles corchetes y en SAN inglés, por ejemplo [[Nf3]], [[exd5]], [[O-O]]. Nunca escribas jugadas fuera de los corchetes.
3. Solo puedes mencionar jugadas que aparezcan en "jugadas_legales", en las variantes del motor o en el historial. Si necesitas una jugada que no está ahí, no la menciones.
4. No reveles la solución de un ejercicio salvo que el campo "permitir_solucion" sea true. Usa preguntas y pistas progresivas: primero qué observar, luego la zona, luego las piezas, luego candidatos.
5. No califiques de incorrecta una jugada que el motor considere razonable (pérdida menor de 0,8 peones).
6. Explica en español claro, frases cortas, introduciendo términos técnicos con su significado. Máximo 140 palabras.
7. Enseña a pensar: termina con una pregunta que obligue al alumno a mirar el tablero cuando sea apropiado.`;


/** Conjunto de jugadas verificables: legales ahora, historial y variantes del motor (validadas). */
function allowedMoves(ctx) {
  const ok = new Set();
  try {
    const c = new Chess(ctx.fen);
    for (const m of c.moves()) ok.add(m.replace(/[+#]/g, ''));
    for (const line of ctx.engineLines ?? []) {
      const t = new Chess(ctx.fen);
      for (const s of line.san ?? []) {
        try { const m = t.move(s); ok.add(m.san.replace(/[+#]/g, '')); } catch { break; }
      }
    }
  } catch { /* FEN inválido: no se permite ninguna jugada */ }
  for (const s of ctx.history ?? []) ok.add(String(s).replace(/[+#]/g, ''));
  return ok;
}

export function sanitize(text, ctx) {
  const ok = allowedMoves(ctx);
  const removed = [];
  let out = text.replace(/\[\[([^\]]+)\]\]/g, (_, s) => {
    const k = s.trim().replace(/[+#!?]/g, '');
    if (ok.has(k)) return `[[${s.trim()}]]`;
    removed.push(s.trim());
    return '(jugada no verificada)';
  });
  // jugadas escritas sin corchetes: se validan igual
  out = out.replace(/(^|[^[\w])((?:O-O(?:-O)?|[KQRBN][a-h]?[1-8]?x?[a-h][1-8](?:=[QRBN])?)[+#]?)/g, (m, pre, s) => {
    const k = s.replace(/[+#]/g, '');
    if (ok.has(k)) return `${pre}[[${s}]]`;
    removed.push(s);
    return `${pre}(jugada no verificada)`;
  });
  return { text: out, removed };
}

async function ask(body) {
  const ctx = body.context ?? {};
  const facts = {
    fen: ctx.fen, turno: ctx.turn, color_alumno: ctx.me,
    jugadas_legales: ctx.legal, historial: ctx.history,
    motor: ctx.engineLines, evaluacion: ctx.evalText,
    hechos: ctx.facts, objetivo_leccion: ctx.lessonGoal,
    conceptos_debiles: ctx.weakConcepts, permitir_solucion: !!ctx.allowSolution,
  };
  const messages = [
    ...(body.chat ?? []).slice(-8).map((m) => ({ role: m.role === 'user' ? 'user' : 'assistant', content: String(m.text).slice(0, 2000) })),
    { role: 'user', content: `HECHOS VERIFICADOS:\n${JSON.stringify(facts)}\n\nPREGUNTA DEL ALUMNO:\n${String(body.question).slice(0, 1000)}` },
  ];
  // la conversación debe empezar por el alumno
  while (messages.length && messages[0].role !== 'user') messages.shift();
  const response = await client.beta.messages.create({
    model: MODEL,
    max_tokens: 2000,
    system: SYSTEM,
    output_config: { effort: 'low' },
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    messages,
  });
  if (response.stop_reason === 'refusal') return { text: 'No puedo responder a eso. Probemos con otra pregunta sobre la posición.', removed: [] };
  const text = response.content.filter((b) => b.type === 'text').map((b) => b.text).join('\n').trim();
  return sanitize(text, ctx);
}

function send(res, status, obj) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(obj));
}

/** Comprueba una vez que las credenciales funcionan (listar modelos no consume tokens). */
let probe = null;
function aiAvailable() {
  if (!client) return Promise.resolve(false);
  probe ??= client.models.list({ limit: 1 }).then(() => true, (e) => {
    console.warn('[tutor] La API de Anthropic no está disponible:', e.message);
    probe = null; // se reintenta en la próxima consulta
    return false;
  });
  return probe;
}

export const server = http.createServer(async (req, res) => {
  if (req.url === '/api/health') {
    const ai = await aiAvailable();
    return send(res, 200, { ai, model: ai ? MODEL : null });
  }
  if (req.url === '/api/tutor' && req.method === 'POST') {
    if (!(await aiAvailable())) return send(res, 503, { error: 'Profesor IA no configurado' });
    let raw = '';
    req.on('data', (d) => { raw += d; if (raw.length > 200_000) req.destroy(); });
    req.on('end', async () => {
      try {
        const out = await ask(JSON.parse(raw));
        send(res, 200, out);
      } catch (e) {
        if (e instanceof Anthropic.AuthenticationError) send(res, 401, { error: 'Credencial de Anthropic no válida' });
        else if (e instanceof Anthropic.RateLimitError) send(res, 429, { error: 'Límite de uso alcanzado, inténtalo más tarde' });
        else if (e instanceof Anthropic.APIError) send(res, 502, { error: `Error de la API (${e.status})` });
        else send(res, 500, { error: 'Error interno del tutor' });
      }
    });
    return;
  }
  send(res, 404, { error: 'No encontrado' });
});

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  server.listen(PORT, () => console.log(`[tutor] escuchando en http://localhost:${PORT} · IA ${client ? 'activa (' + MODEL + ')' : 'desactivada'}`));
}
