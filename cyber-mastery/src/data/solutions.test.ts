// Ejecuta cada ejercicio de código con el MISMO arnés de Python que usa el navegador (copiado del worker)
// sobre CPython local: la solución de referencia debe pasar todas sus pruebas y el código inicial no.
// Requiere python3 en el sistema; si no existe, la prueba se omite (el resto de la suite sigue).
import { describe, it, expect } from 'vitest';
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { LESSONS } from './lessons';
import { REMEDIATION } from './remediation';
import { MISSION2_TESTS } from './missions';
import { SQLI_VULNERABLE, SQLI_SOLUTION, SQLI_TESTS } from './lessons/f5';
import { LAB_SCHEMA } from '../engine/labdb';
import type { CodeExercise } from '../types';

const hasPython = spawnSync('python3', ['--version']).status === 0;

const workerSrc = readFileSync(new URL('../workers/python.worker.ts', import.meta.url), 'utf8');
const HARNESS = workerSrc.slice(workerSrc.indexOf('String.raw`') + 'String.raw`'.length, workerSrc.indexOf('`;', workerSrc.indexOf('String.raw`')));

const RUNNER = String.raw`
import json, sys, sqlite3, types
datos = json.load(open(sys.argv[1], encoding="utf-8"))
esquema = datos["esquema"]
estado = {"db": None}
def _reset():
    estado["db"] = sqlite3.connect(":memory:")
    estado["db"].row_factory = sqlite3.Row
    estado["db"].executescript(esquema)
class _Filas(list):
    def to_py(self): return self
class _Res:
    def __init__(self, filas, error): self.filas, self.error = _Filas(filas), error
def _consultar(sql, params):
    try:
        cur = estado["db"].execute(sql, list(params))
        return _Res([dict(r) for r in cur.fetchall()], None)
    except Exception as e:
        return _Res([], str(e))
sys.modules["_labdb_js"] = types.SimpleNamespace(consultar=_consultar)
_labdb_js_reset = _reset
exec(compile(datos["arnes"], "<arnes>", "exec"))
resultados = []
for c in datos["casos"]:
    r = _correr(c["codigo"], c.get("stdin", []), c["pruebas"], c.get("db", False))
    resultados.append({"id": c["id"], "error": r["error"], "pruebas": r["pruebas"]})
print(json.dumps(resultados, ensure_ascii=False))
`;

interface Case { id: string; codigo: string; stdin?: string[]; pruebas: string; db?: boolean; debePasar: boolean }

function run(cases: Case[]) {
  const dir = mkdtempSync(join(tmpdir(), 'cm-sol-'));
  writeFileSync(join(dir, 'datos.json'), JSON.stringify({ arnes: HARNESS, esquema: LAB_SCHEMA, casos: cases }));
  writeFileSync(join(dir, 'runner.py'), RUNNER);
  const out = execFileSync('python3', ['-I', join(dir, 'runner.py'), join(dir, 'datos.json')], { encoding: 'utf8', timeout: 60000 });
  return JSON.parse(out) as { id: string; error: unknown; pruebas: { nombre: string; ok: boolean; mensaje: string }[] | null }[];
}

const codeExercises = [...LESSONS.flatMap((l) => l.sections.flatMap((s) => s.exercises ?? [])), ...REMEDIATION].filter((e): e is CodeExercise => e.type === 'code');

describe.skipIf(!hasPython)('soluciones de referencia (arnés real de Python)', () => {
  const cases: Case[] = [];
  for (const e of codeExercises) {
    const db = e.skill === 'sqli';
    cases.push({ id: `${e.id}:solucion`, codigo: e.solution, stdin: e.stdin, pruebas: e.tests, db, debePasar: true });
    cases.push({ id: `${e.id}:inicial`, codigo: e.starter, stdin: e.stdin, pruebas: e.tests, db, debePasar: false });
  }
  cases.push({ id: 'm2:inicial', codigo: 'nombre = input("Nombre del servidor: ")\n', stdin: ['web01', '4'], pruebas: MISSION2_TESTS, debePasar: false });
  cases.push({ id: 'm2:solucion', codigo: 'nombre = input("Nombre del servidor: ")\nnucleos = int(input("Núcleos: "))\nprint(f"INVENTARIO: {nombre} tiene {nucleos} núcleos ({nucleos * 2} hilos)")', stdin: ['web01', '4'], pruebas: MISSION2_TESTS, debePasar: true });
  cases.push({ id: 'm5:vulnerable', codigo: SQLI_VULNERABLE, pruebas: SQLI_TESTS, db: true, debePasar: false });
  cases.push({ id: 'm5:solucion', codigo: SQLI_SOLUTION, pruebas: SQLI_TESTS, db: true, debePasar: true });

  it(`hay ejercicios de código para revisar (${codeExercises.length})`, () => expect(codeExercises.length).toBeGreaterThan(10));

  it('cada solución pasa todas sus pruebas y cada código inicial falla al menos una', () => {
    const res = run(cases);
    const problemas: string[] = [];
    res.forEach((r, i) => {
      const c = cases[i];
      const pasa = !r.error && !!r.pruebas && r.pruebas.length > 0 && r.pruebas.every((t) => t.ok);
      if (c.debePasar && !pasa) problemas.push(`${r.id} debería pasar: ${JSON.stringify(r.error ?? r.pruebas?.filter((t) => !t.ok))}`);
      if (!c.debePasar && pasa) problemas.push(`${r.id} NO debería pasar todas las pruebas sin modificarlo`);
    });
    expect(problemas).toEqual([]);
  });
});
