/// <reference lib="webworker" />
// Ejecuta Python (Pyodide/WebAssembly) en un Web Worker aislado:
// - No tiene acceso al DOM ni a los archivos del usuario (usa un sistema de archivos en memoria).
// - Tras inicializar, se eliminan fetch, XMLHttpRequest, WebSocket e importScripts: el código no puede salir a la red.
// - El hilo principal impone un límite de tiempo y termina el worker si se excede (bucles infinitos).

import { loadPyodide, type PyodideInterface } from 'pyodide';
import initSqlJs, { type Database } from 'sql.js';
import { LAB_SCHEMA } from '../engine/labdb';

declare const self: DedicatedWorkerGlobalScope;

let py: PyodideInterface | null = null;
let SQL: Awaited<ReturnType<typeof initSqlJs>> | null = null;

const HARNESS = String.raw`
import sys, io, types, traceback, linecache, contextlib, builtins

_RUTA = "/tmp/estudiante.py"

class ErrorSQL(Exception):
    pass

def _crear_labdb():
    import _labdb_js
    m = types.ModuleType("labdb")
    m.ErrorSQL = ErrorSQL
    def consultar(sql, parametros=None):
        """Ejecuta una consulta en la base SQLite del laboratorio y devuelve una lista de diccionarios."""
        if not isinstance(sql, str):
            raise TypeError("sql debe ser un texto (str)")
        params = list(parametros) if parametros is not None else []
        r = _labdb_js.consultar(sql, params)
        if r.error:
            raise ErrorSQL(r.error)
        return [dict(fila) for fila in r.filas.to_py()]
    m.consultar = consultar
    return m

# Segunda capa de aislamiento: el código del estudiante no puede importar los puentes hacia JavaScript.
# (La primera capa está en el lado JS: las API de red del worker se eliminan.)
_BLOQUEADOS = {"js", "pyodide_js", "pyodide", "_pyodide", "micropip", "_labdb_js", "pyodide_http"}
_import_real = builtins.__import__

def _import_seguro(name, globals=None, locals=None, fromlist=(), level=0):
    if level == 0 and name.split(".")[0] in _BLOQUEADOS:
        raise ImportError(f"El módulo '{name}' no está disponible: tu código se ejecuta aislado del navegador y de la red.")
    return _import_real(name, globals, locals, fromlist, level)

_builtins_estudiante = dict(builtins.__dict__)
_builtins_estudiante["__import__"] = _import_seguro

def _ejecutar_codigo(codigo, entradas, usar_db):
    salida = io.StringIO()
    cola = list(entradas)
    def _input(prompt=""):
        prompt = str(prompt)
        if not cola:
            raise EOFError("El programa pidió más datos con input() de los que se le entregaron")
        valor = cola.pop(0)
        if prompt:
            salida.write(prompt + valor + "\n")
        return valor
    ns = {"__name__": "__main__", "__file__": _RUTA, "input": _input, "__builtins__": _builtins_estudiante}
    if usar_db:
        _labdb_js_reset()
        sys.modules["labdb"] = _crear_labdb()
    with open(_RUTA, "w") as f:
        f.write(codigo)
    linecache.checkcache(_RUTA)
    error = None
    with contextlib.redirect_stdout(salida):
        try:
            exec(compile(codigo, _RUTA, "exec"), ns)
        except SystemExit:
            pass
        except BaseException as e:
            linea = None
            if isinstance(e, SyntaxError):
                linea = e.lineno
            else:
                for fr in traceback.extract_tb(e.__traceback__):
                    if fr.filename == _RUTA:
                        linea = fr.lineno
            error = {"tipo": type(e).__name__, "mensaje": str(e), "linea": linea,
                     "traza": "".join(traceback.format_exception_only(type(e), e)).strip()}
    return salida.getvalue(), error, ns

def _correr(codigo, entradas, pruebas, usar_db):
    salida, error, ns = _ejecutar_codigo(codigo, entradas, usar_db)
    resultados = None
    if pruebas is not None and error is None:
        resultados = []
        bloques = []
        actual = None
        for l in pruebas.split("\n"):
            if l.strip().startswith("# test:"):
                actual = [l.strip()[7:].strip(), []]
                bloques.append(actual)
            elif actual is not None:
                actual[1].append(l)
        def ejecutar(entradas2):
            s, err, _ = _ejecutar_codigo(codigo, list(entradas2), usar_db)
            if err:
                return s + "\n[" + err["tipo"] + ": " + err["mensaje"] + "]"
            return s
        for nombre, lineas in bloques:
            entorno = dict(ns)
            entorno["salida"] = salida
            entorno["ejecutar"] = ejecutar
            try:
                with contextlib.redirect_stdout(io.StringIO()):
                    exec("\n".join(lineas), entorno)
                resultados.append({"nombre": nombre, "ok": True, "mensaje": ""})
            except AssertionError as e:
                resultados.append({"nombre": nombre, "ok": False, "mensaje": str(e) or "La condición esperada no se cumple"})
            except BaseException as e:
                resultados.append({"nombre": nombre, "ok": False, "mensaje": type(e).__name__ + ": " + str(e)})
    return {"salida": salida, "error": error, "pruebas": resultados}
`;

let db: Database | null = null;

function resetDb() {
  db?.close();
  db = new SQL!.Database();
  db.run(LAB_SCHEMA);
}

async function init() {
  self.postMessage({ type: 'status', text: 'Cargando Python (WebAssembly)…' });
  SQL = await initSqlJs({ locateFile: () => '/vendor/sqljs/sql-wasm.wasm' });
  resetDb();
  py = await loadPyodide({ indexURL: '/vendor/pyodide/', stdout: () => {}, stderr: () => {} });
  py.registerJsModule('_labdb_js', {
    consultar: (sql: string, params: any) => {
      try {
        const p = params && typeof params.toJs === 'function' ? params.toJs() : params ?? [];
        const stmt = db!.prepare(sql);
        stmt.bind(p);
        const filas: Record<string, unknown>[] = [];
        while (stmt.step()) filas.push(stmt.getAsObject());
        stmt.free();
        return { error: null, filas };
      } catch (e) {
        return { error: String((e as Error).message ?? e), filas: [] };
      }
    },
  });
  (py.globals as any).set('_labdb_js_reset', () => resetDb());
  await py.runPythonAsync(HARNESS);
  // Cerrar las salidas de red del worker una vez cargado todo.
  // Se recorre toda la cadena de prototipos (WorkerGlobalScope, EventTarget…) para que no queden copias accesibles.
  const BLOCK = ['fetch', 'XMLHttpRequest', 'WebSocket', 'WebSocketStream', 'WebTransport', 'EventSource', 'importScripts', 'Request', 'Worker', 'SharedWorker', 'BroadcastChannel', 'caches', 'indexedDB'];
  for (const k of BLOCK) {
    for (let o: any = self; o; o = Object.getPrototypeOf(o)) {
      if (Object.prototype.hasOwnProperty.call(o, k)) { try { delete o[k]; } catch { /* no configurable */ } }
    }
    try { Object.defineProperty(self, k, { value: undefined, configurable: false, writable: false }); } catch { /* ignorar */ }
  }
  self.postMessage({ type: 'ready', version: py.version });
}

const ready = init().catch((e) => {
  self.postMessage({ type: 'fatal', text: String(e?.message ?? e) });
  throw e;
});

self.onmessage = async (ev: MessageEvent) => {
  const msg = ev.data;
  if (msg?.type !== 'run') return;
  await ready;
  try {
    const correr = py!.globals.get('_correr');
    const res = correr(String(msg.code), py!.toPy(msg.stdin ?? []), typeof msg.tests === "string" ? msg.tests : undefined, !!msg.useDb);
    const js = res.toJs({ dict_converter: Object.fromEntries });
    res.destroy();
    correr.destroy();
    self.postMessage({ type: 'result', id: msg.id, ...js });
  } catch (e) {
    self.postMessage({ type: 'result', id: msg.id, salida: '', error: { tipo: 'ErrorInterno', mensaje: String((e as Error).message ?? e), linea: null, traza: '' }, pruebas: null });
  }
};
