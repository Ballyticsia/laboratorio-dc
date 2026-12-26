/**
 * Valida con Stockfish las soluciones de los ejercicios de jugada:
 * la solución debe estar a menos de `tol` cp de la mejor jugada, y si la mejor
 * jugada no está entre las soluciones, se avisa (podría ser otra respuesta válida).
 * Uso: npm run validate:engine
 * (Stockfish no arranca dentro de vitest/vite-node, por eso los ejercicios se exportan
 * primero a JSON con scripts/dump-exercises.ts y aquí se validan con node puro.)
 */
import { spawn } from 'node:child_process';
import { resolve } from 'node:path';
import { readFileSync } from 'node:fs';
import { Chess } from 'chess.js';

export function startEngine() {
  const p = spawn(process.execPath, [resolve(process.cwd(), 'node_modules/stockfish/bin/stockfish-19-lite-single.js')]);
  let buf = '';
  const waiters = [];
  p.stdout.on('data', (d) => {
    buf += d.toString();
    let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
      for (const w of [...waiters]) w(line);
    }
  });
  const send = (s) => p.stdin.write(s + '\n');
  const until = (pred, onLine) => new Promise((res) => { const w = (l) => { onLine?.(l); if (pred(l)) { waiters.splice(waiters.indexOf(w), 1); res(l); } }; waiters.push(w); });
  return {
    async init() { send('uci'); await until((l) => l === 'uciok'); send('isready'); await until((l) => l === 'readyok'); },
    /** Evalúa cada jugada legal (searchmoves) a profundidad d; devuelve Map uci -> cp para quien mueve. */
    async scores(fen, depth, multipv = 60, searchmoves = []) {
      send(`setoption name MultiPV value ${multipv}`);
      send(`position fen ${fen}`);
      const out = new Map();
      send(`go depth ${depth}${searchmoves.length ? ' searchmoves ' + searchmoves.join(' ') : ''}`);
      await until((l) => l.startsWith('bestmove'), (l) => {
        const m = l.match(/ depth (\d+) .*multipv (\d+) score (cp|mate) (-?\d+) .* pv (\S+)/);
        if (m && Number(m[1]) === depth) out.set(m[5], m[3] === 'mate' ? (Number(m[4]) > 0 ? 10000 - Number(m[4]) : -10000 - Number(m[4])) : Number(m[4]));
      });
      return out;
    },
    quit() { send('quit'); },
  };
}

async function main(file) {
  const list = JSON.parse(readFileSync(file, 'utf8'));
  const eng = startEngine();
  await eng.init();
  const problems = [];
  for (const e of list) {
    const toUci = (san) => { const m = new Chess(e.fen).move(san); return m.from + m.to + (m.promotion ?? ''); };
    const sols = e.solutions.map(toUci);
    const judge = (sc) => {
      const out = [];
      const best = Math.max(...sc.values());
      const bestUci = [...sc.entries()].find(([, v]) => v === best)[0];
      const tol = e.acceptWithinCp ?? (e.verify === 'safe' ? 150 : 60);
      // ganar de otra forma también vale: mate, o ambas jugadas con ventaja decisiva
      const won = (v) => (best > 5000 && v > 500) || (v >= 400 && best - v < 600) || v >= 1000;
      for (const [i, sol] of e.solutions.entries()) {
        const v = sc.get(sols[i]);
        if (v === undefined) { out.push(`${e.id} ${sol}: sin evaluación`); continue; }
        if (best - v > tol && !won(v)) out.push(`${e.id} ${sol}: ${v} frente a la mejor ${bestUci} ${best}`);
      }
      if (!sols.includes(bestUci) && !e.acceptWithinCp && e.verify !== 'safe' && e.verify !== 'mate' && e.verify !== 'castles') {
        const solBest = Math.max(...sols.map((u) => sc.get(u) ?? -99999));
        if (best - solBest > 50 && !won(solBest)) out.push(`${e.id} el motor prefiere ${bestUci} (${best}) a ${e.solutions.join('/')} (${solBest})`);
      }
      return { out, bestUci };
    };
    const first = judge(await eng.scores(e.fen, 14));
    if (!first.out.length) continue;
    // A profundidad 14 el motor a veces no ve un mate largo o valora mal una posición tranquila:
    // antes de avisar, se comparan la solución y la jugada preferida a profundidad 20.
    const moves = [...new Set([first.bestUci, ...sols])];
    const deep = judge(await eng.scores(e.fen, 20, moves.length, moves));
    problems.push(...deep.out);
  }
  eng.quit();
  console.log(`${list.length} ejercicios de jugada revisados con Stockfish.`);
  console.log(problems.length ? problems.join('\n') : 'Sin problemas.');
  process.exit(problems.length ? 1 : 0);
}

if (process.argv[1]?.endsWith('validate-engine.mjs')) main(process.argv[2] ?? 'exercises.json');
