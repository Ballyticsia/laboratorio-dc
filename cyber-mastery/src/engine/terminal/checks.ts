// Validadores automáticos para ejercicios y misiones de terminal.
// Revisan el ESTADO del sistema de archivos simulado y el historial, no solo el texto escrito.

import type { Shell } from './shell';

export interface CheckResult {
  ok: boolean;
  steps: { label: string; done: boolean }[];
  feedback: string;
}

const ran = (sh: Shell, re: RegExp, okOnly = true) => sh.history.some((h) => re.test(h.line) && (!okOnly || h.code === 0));

export type CheckFn = (sh: Shell) => CheckResult;

function build(steps: { label: string; done: boolean }[], success: string, pendingTip: string): CheckResult {
  const ok = steps.every((s) => s.done);
  return { ok, steps, feedback: ok ? success : pendingTip };
}

export const CHECKS: Record<string, CheckFn> = {
  'pwd-ls': (sh) => build([
    { label: 'Mostrar tu ubicación con pwd', done: ran(sh, /^pwd\b/) },
    { label: 'Listar el contenido con ls', done: ran(sh, /^ls\b/) },
  ], 'Muy bien: pwd te dijo DÓNDE estás y ls QUÉ hay ahí. Son las dos preguntas que harás siempre al entrar a un sistema.', 'Escribe pwd y presiona Enter; después escribe ls.'),

  'ver-ocultos': (sh) => build([
    { label: 'Listar incluyendo ocultos (ls -a o ls -la)', done: ran(sh, /^ls\s+(-\w*a\w*)/) },
    { label: 'Leer el archivo oculto .oculto', done: ran(sh, /^cat\s+(\S*\/)?\.oculto\b/) },
  ], 'Exacto: los nombres que empiezan con punto están ocultos a ls, pero no protegidos. Ocultar no es proteger.', 'Pista: la opción -a de ls muestra "all" (todo).'),

  'navegar-crear': (sh) => {
    const node = sh.fs.get('/home/estudiante/proyectos/mision1/informe.txt');
    return build([
      { label: 'Entrar a la carpeta proyectos (cd)', done: sh.history.some((h) => h.code === 0 && /^cd\b/.test(h.line) && h.line.includes('proyectos')) || sh.cwd.startsWith('/home/estudiante/proyectos') },
      { label: 'Crear la carpeta proyectos/mision1', done: sh.fs.get('/home/estudiante/proyectos/mision1')?.type === 'dir' },
      { label: 'Crear el archivo mision1/informe.txt', done: node?.type === 'file' },
      { label: 'Escribir dentro el texto: completado', done: !!node?.content?.toLowerCase().includes('completado') },
    ], 'Misión cumplida: navegaste, creaste una carpeta, un archivo y escribiste en él usando redirección. Eso es exactamente lo que harás al guardar evidencias en una evaluación real.', 'Revisa la lista: cada paso se marca solo cuando el sistema de archivos realmente cambia.');
  },

  'permisos-600': (sh) => {
    const n = sh.fs.get('/home/estudiante/clave.txt');
    return build([
      { label: 'Crear clave.txt en tu carpeta personal', done: n?.type === 'file' },
      { label: 'Dejarlo con permisos 600 (rw-------)', done: !!n && (n.mode & 0o777) === 0o600 },
    ], 'Correcto: 600 = solo el dueño lee y escribe. Así se protegen claves privadas (por ejemplo, ~/.ssh/id_ed25519 debe tener 600).', 'Crea el archivo con touch y luego usa chmod con el número que da rw- al dueño y nada al resto.');
  },

  'grep-fallidos': (sh) => build([
    { label: 'Buscar "Failed" en /var/log/auth.log con grep', done: ran(sh, /^grep\b.*failed.*auth\.log/i) || ran(sh, /auth\.log.*\|\s*grep\b.*failed/i) },
    { label: 'Contar cuántos intentos fallidos hay (grep -c o | wc -l)', done: ran(sh, /grep\s+-\w*c\w*.*failed/i) || ran(sh, /failed.*\|\s*wc\s+-l/i) },
  ], 'Bien hecho. Hay 3 intentos fallidos desde 203.0.113.77 (una dirección de documentación, reservada para ejemplos). Así empieza la detección de fuerza bruta.', 'Usa grep con el patrón Failed sobre /var/log/auth.log. Para contar, agrega -c.'),

  'mision1-completa': (sh) => CHECKS['navegar-crear'](sh),
};
