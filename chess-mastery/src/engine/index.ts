/**
 * Servicio de motor: usa Stockfish si puede cargarlo; si no, el motor JS interno.
 * Toda evaluación y toda variante que muestra la app sale de aquí (nunca del texto del tutor).
 */
import { Chess } from 'chess.js';
import { StockfishEngine } from './stockfish';
import { jsAnalyze } from './jsEngine';
import { styleBonus, type Style } from './personas';
import { lineScore, type AnalyzeOptions, type EngineKind, type EngineLine } from './types';

export * from './types';

let sf: StockfishEngine | null = null;
let kind: EngineKind = 'js';
let initPromise: Promise<EngineKind> | null = null;
const listeners = new Set<(k: EngineKind) => void>();

/**
 * Stockfish 10 en asm.js (no necesita WebAssembly), servido por jsDelivr desde el paquete npm
 * `stockfish`. Se usa cuando la app no tiene sus propios archivos de Stockfish (p. ej. dentro de
 * claude.ai). Versión fija para que el archivo no cambie.
 */
export const STOCKFISH_CDN = 'https://cdn.jsdelivr.net/npm/stockfish@10.0.2/src/stockfish.asm.js';

export function engineKind(): EngineKind { return kind; }
export function engineLabel(k: EngineKind): string {
  return k === 'stockfish' ? 'Stockfish 19 (WebAssembly, en tu dispositivo)'
    : k === 'stockfish10' ? 'Stockfish 10 (asm.js, cargado desde jsDelivr, corre en tu dispositivo)'
    : 'motor interno de respaldo (más débil; Stockfish no se pudo cargar o aún está cargando)';
}
export function onEngineChange(fn: (k: EngineKind) => void) { listeners.add(fn); return () => listeners.delete(fn); }

export function initEngine(): Promise<EngineKind> {
  if (initPromise) return initPromise;
  initPromise = (async () => {
    if (typeof Worker === 'undefined') return (kind = 'js');
    if (typeof WebAssembly !== 'undefined') {
      try {
        const url = new URL('stockfish/stockfish-19-lite-single.js', document.baseURI).href;
        const e = new StockfishEngine(url);
        await e.ready;
        sf = e; kind = 'stockfish';
      } catch (err) {
        console.warn('[motor] Stockfish 19 no disponible:', err);
      }
    }
    if (!sf) {
      try {
        // un worker propio (blob) que importa el motor del CDN
        const src = URL.createObjectURL(new Blob([`importScripts(${JSON.stringify(STOCKFISH_CDN)});`], { type: 'text/javascript' }));
        const e = new StockfishEngine(src, { timeoutMs: 30000, maxMs: 6000 });
        await e.ready;
        sf = e; kind = 'stockfish10';
      } catch (err) {
        console.warn('[motor] Stockfish 10 no disponible, se usa el motor interno:', err);
        kind = 'js';
      }
    }
    listeners.forEach((l) => l(kind));
    return kind;
  })();
  return initPromise;
}

const cache = new Map<string, EngineLine[]>();

export async function analyze(fen: string, opts: AnalyzeOptions = {}): Promise<EngineLine[]> {
  // mientras Stockfish carga (puede tardar en el celular) responde el motor interno
  await Promise.race([initEngine(), new Promise((r) => setTimeout(r, 5000))]);
  const key = `${kind}|${fen}|${opts.depth ?? ''}|${opts.movetime ?? ''}|${opts.multipv ?? 1}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const c = new Chess(fen);
  if (c.isGameOver()) return [];
  let res: EngineLine[];
  if (sf) res = await sf.analyze(fen, opts);
  else {
    await new Promise((r) => setTimeout(r, 0));
    res = jsAnalyze(fen, Math.min(3, Math.max(1, Math.round((opts.depth ?? 10) / 5))), opts.multipv ?? 1, 900);
  }
  if (cache.size > 2000) cache.clear();
  cache.set(key, res);
  return res;
}

/** Evaluación desde el punto de vista de las blancas. */
export async function evalWhite(fen: string, depth = 12): Promise<{ cp: number; mate: number | null; best?: EngineLine }> {
  const turn = fen.split(' ')[1];
  const c = new Chess(fen);
  if (c.isCheckmate()) return { cp: turn === 'w' ? -10000 : 10000, mate: 0 };
  if (c.isDraw()) return { cp: 0, mate: null };
  const [l] = await analyze(fen, { depth });
  if (!l) return { cp: 0, mate: null };
  const sign = turn === 'w' ? 1 : -1;
  return { cp: sign * lineScore(l), mate: l.mate !== null ? sign * l.mate : null, best: l };
}

export interface Level { id: number; name: string; depth: number; randomP: number; temp: number; elo: string }

export const LEVELS: Level[] = [
  { id: 1, name: 'Aprendiz', depth: 3, randomP: 0.45, temp: 300, elo: '≈ 400' },
  { id: 2, name: 'Novato', depth: 4, randomP: 0.3, temp: 220, elo: '≈ 600' },
  { id: 3, name: 'Aficionado', depth: 5, randomP: 0.2, temp: 160, elo: '≈ 800' },
  { id: 4, name: 'Club inicial', depth: 6, randomP: 0.12, temp: 110, elo: '≈ 1000' },
  { id: 5, name: 'Club', depth: 7, randomP: 0.07, temp: 70, elo: '≈ 1200' },
  { id: 6, name: 'Club fuerte', depth: 8, randomP: 0.04, temp: 45, elo: '≈ 1400' },
  { id: 7, name: 'Experto local', depth: 10, randomP: 0.02, temp: 25, elo: '≈ 1600' },
  { id: 8, name: 'Candidato', depth: 12, randomP: 0, temp: 12, elo: '≈ 1900' },
  { id: 9, name: 'Maestro', depth: 14, randomP: 0, temp: 5, elo: '≈ 2200' },
  { id: 10, name: 'Motor completo', depth: 18, randomP: 0, temp: 0, elo: '2700+' },
];

/** Elige la jugada del ordenador según el nivel (con errores humanos en niveles bajos) y el estilo del personaje. */
export async function chooseMove(fen: string, levelId: number, rng: () => number = Math.random, style?: Style): Promise<string> {
  const lvl = LEVELS.find((l) => l.id === levelId) ?? LEVELS[2];
  const c = new Chess(fen);
  const legal = c.moves({ verbose: true });
  if (!legal.length) throw new Error('Sin jugadas legales');
  // A partir del nivel 3 nunca deja pasar un mate en 1
  if (lvl.id >= 3) {
    for (const m of legal) {
      c.move(m);
      const mate = c.isCheckmate();
      c.undo();
      if (mate) return m.from + m.to + (m.promotion ?? '');
    }
  }
  if (rng() < lvl.randomP) {
    // la jugada «humana» al azar también sigue el gusto del personaje
    const liked = style ? legal.filter((m) => styleBonus(fen, m, style) >= 25) : [];
    const from = liked.length && rng() < 0.6 ? liked : legal;
    const m = from[Math.floor(rng() * from.length)];
    return m.from + m.to + (m.promotion ?? '');
  }
  const lines = await analyze(fen, { depth: lvl.depth, multipv: lvl.temp > 0 ? 5 : 1 });
  if (!lines.length) { const m = legal[0]; return m.from + m.to + (m.promotion ?? ''); }
  if (lvl.temp <= 0 || lines.length === 1) return lines[0].uci[0];
  const best = lineScore(lines[0]);
  // el estilo pesa menos cuanto más fuerte es el nivel, y nunca a cambio de perder más de 1,2 peones
  const scale = Math.max(0.2, Math.min(1, lvl.temp / 60));
  const bonus = (l: (typeof lines)[number]) => {
    if (!style || best - lineScore(l) > 120) return 0;
    const u = l.uci[0];
    const mv = legal.find((m) => m.from + m.to + (m.promotion ?? '') === u);
    return mv ? styleBonus(fen, mv, style) * scale : 0;
  };
  const w = lines.map((l) => Math.exp((lineScore(l) + bonus(l) - best) / lvl.temp));
  const total = w.reduce((a, b) => a + b, 0);
  let r = rng() * total;
  for (let i = 0; i < lines.length; i++) { r -= w[i]; if (r <= 0) return lines[i].uci[0]; }
  return lines[0].uci[0];
}

export type MoveClass = 'excelente' | 'buena' | 'razonable' | 'imprecisión' | 'error' | 'error grave';

/**
 * Clasifica una jugada por la pérdida de evaluación (cp) respecto a la mejor.
 * Una jugada "razonable" NO se considera incorrecta aunque el motor prefiera otra.
 */
export function classifyLoss(lossCp: number): MoveClass {
  if (lossCp <= 15) return 'excelente';
  if (lossCp <= 40) return 'buena';
  if (lossCp <= 80) return 'razonable';
  if (lossCp <= 160) return 'imprecisión';
  if (lossCp <= 350) return 'error';
  return 'error grave';
}

export function isAcceptable(cls: MoveClass): boolean {
  return cls === 'excelente' || cls === 'buena' || cls === 'razonable';
}

/**
 * Evalúa una jugada concreta: compara la mejor jugada del motor con la jugada hecha.
 * Las puntuaciones están limitadas para que en posiciones ya ganadas no se castigue en exceso.
 */
export async function judgeMove(fenBefore: string, uci: string, depth = 12): Promise<{
  cls: MoveClass; lossCp: number; best: EngineLine | undefined; before: number; after: number;
}> {
  const turn = fenBefore.split(' ')[1];
  const sign = turn === 'w' ? 1 : -1;
  const lines = await analyze(fenBefore, { depth, multipv: 1 });
  const best = lines[0];
  const c = new Chess(fenBefore);
  c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  const ev = await evalWhite(c.fen(), depth);
  const clamp = (v: number) => Math.max(-1500, Math.min(1500, v));
  const before = clamp(lineScore(best));
  const after = clamp(sign * ev.cp);
  const sameAsBest = best?.uci[0] === uci;
  const lossCp = sameAsBest ? 0 : Math.max(0, before - after);
  return { cls: classifyLoss(lossCp), lossCp, best, before, after };
}
