/** Envoltorio UCI para Stockfish (WASM, un hilo) ejecutado en un Web Worker. */
import type { AnalyzeOptions, EngineLine } from './types';
import { Chess } from 'chess.js';

type Job = { run: () => void };

export class StockfishEngine {
  private worker: Worker;
  private queue: Job[] = [];
  private busy = false;
  private listener: ((line: string) => void) | null = null;
  ready: Promise<void>;

  /** Tope de tiempo por análisis (ms): con un motor lento, mejor una respuesta a tiempo que la profundidad pedida. */
  private maxMs: number;

  constructor(url: string, opts: { timeoutMs?: number; maxMs?: number } = {}) {
    this.maxMs = opts.maxMs ?? 0;
    this.worker = new Worker(url);
    this.worker.onmessage = (e) => this.listener?.(String(e.data));
    this.ready = new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error('Stockfish no respondió')), opts.timeoutMs ?? 15000);
      this.worker.onerror = (e) => { clearTimeout(t); reject(new Error('No se pudo cargar Stockfish: ' + e.message)); };
      this.listener = (line) => {
        if (line === 'uciok') this.send('isready');
        if (line === 'readyok') { clearTimeout(t); this.listener = null; resolve(); }
      };
      this.send('uci');
    });
  }

  private send(cmd: string) { this.worker.postMessage(cmd); }

  private enqueue<T>(fn: (done: (v: T) => void) => void): Promise<T> {
    return new Promise<T>((resolve) => {
      const job = { run: () => fn((v) => { this.busy = false; resolve(v); this.next(); }) };
      this.queue.push(job);
      this.next();
    });
  }

  private next() {
    if (this.busy) return;
    const j = this.queue.shift();
    if (!j) return;
    this.busy = true;
    j.run();
  }

  analyze(fen: string, opts: AnalyzeOptions = {}): Promise<EngineLine[]> {
    const multipv = opts.multipv ?? 1;
    return this.enqueue<EngineLine[]>((done) => {
      const lines = new Map<number, EngineLine>();
      this.listener = (line) => {
        if (line.startsWith('info') && line.includes(' pv ')) {
          const mpv = Number(/ multipv (\d+)/.exec(line)?.[1] ?? 1);
          const depth = Number(/ depth (\d+)/.exec(line)?.[1] ?? 0);
          const cp = / score cp (-?\d+)/.exec(line);
          const mate = / score mate (-?\d+)/.exec(line);
          const pv = line.split(' pv ')[1].trim().split(/\s+/);
          lines.set(mpv, { uci: pv, san: [], scoreCp: cp ? Number(cp[1]) : null, mate: mate ? Number(mate[1]) : null, depth });
        } else if (line.startsWith('bestmove')) {
          this.listener = null;
          const out = [...lines.entries()].sort((a, b) => a[0] - b[0]).map(([, l]) => ({ ...l, ...toSan(fen, l.uci) }));
          done(out);
        }
      };
      this.send('ucinewgame');
      this.send(`setoption name MultiPV value ${multipv}`);
      this.send(`position fen ${fen}`);
      const cap = this.maxMs ? ` movetime ${this.maxMs}` : '';
      this.send(opts.movetime ? `go movetime ${opts.movetime}` : `go depth ${opts.depth ?? 12}${cap}`);
    });
  }

  terminate() { this.worker.terminate(); }
}

/** Traduce la variante a SAN validando cada jugada; corta si encuentra algo ilegal. */
export function toSan(fen: string, uci: string[]): { uci: string[]; san: string[] } {
  const c = new Chess(fen);
  const okUci: string[] = [], san: string[] = [];
  for (const u of uci) {
    try {
      const m = c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
      okUci.push(u); san.push(m.san);
    } catch { break; }
  }
  return { uci: okUci, san };
}
