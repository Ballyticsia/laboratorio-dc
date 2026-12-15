// Copia el motor Stockfish (WASM ligero, un hilo) y las piezas SVG a public/.
// Se ejecuta automáticamente después de `npm install`.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const nm = join(root, 'node_modules');

const sfDir = join(root, 'public', 'stockfish');
mkdirSync(sfDir, { recursive: true });
for (const f of ['stockfish-19-lite-single.js', 'stockfish-19-lite-single.wasm']) {
  const src = join(nm, 'stockfish', 'bin', f);
  if (existsSync(src)) copyFileSync(src, join(sfDir, f));
  else console.warn('[copy-assets] No se encontró', src, '— se usará el motor JS interno.');
}

// Piezas "cburnett" (Colin M.L. Burnett, CC BY-SA 3.0) incluidas en chessground.
const css = join(nm, 'chessground', 'assets', 'chessground.cburnett.css');
const pDir = join(root, 'public', 'pieces');
mkdirSync(pDir, { recursive: true });
if (existsSync(css)) {
  const text = readFileSync(css, 'utf8');
  const re = /piece\.(\w+)\.(white|black)\s*\{\s*background-image:\s*url\('data:image\/svg\+xml;base64,([^']+)'\)/g;
  const map = { pawn: 'P', knight: 'N', bishop: 'B', rook: 'R', queen: 'Q', king: 'K' };
  let m, n = 0;
  while ((m = re.exec(text))) {
    const name = (m[2] === 'white' ? 'w' : 'b') + map[m[1]];
    writeFileSync(join(pDir, name + '.svg'), Buffer.from(m[3], 'base64'));
    n++;
  }
  console.log(`[copy-assets] ${n} piezas SVG, motor Stockfish en public/stockfish`);
}
