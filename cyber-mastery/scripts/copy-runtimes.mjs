// Copia los motores WebAssembly (Pyodide y sql.js) a public/vendor para servirlos
// desde el propio servidor: la academia no depende de CDNs externos.
import { cpSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
const root = new URL('..', import.meta.url).pathname;
const dest = join(root, 'public', 'vendor');
mkdirSync(join(dest, 'pyodide'), { recursive: true });
mkdirSync(join(dest, 'sqljs'), { recursive: true });
const py = join(root, 'node_modules', 'pyodide');
if (existsSync(py)) {
  for (const f of ['pyodide.js', 'pyodide.mjs', 'pyodide.asm.js', 'pyodide.asm.mjs', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json']) {
    if (existsSync(join(py, f))) cpSync(join(py, f), join(dest, 'pyodide', f));
  }
}
const sq = join(root, 'node_modules', 'sql.js', 'dist');
if (existsSync(sq)) {
  for (const f of ['sql-wasm.js', 'sql-wasm.wasm']) cpSync(join(sq, f), join(dest, 'sqljs', f));
}
console.log('Motores copiados a public/vendor');
