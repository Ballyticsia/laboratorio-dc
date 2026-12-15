// Cliente del worker de Python: cola de ejecuciones, límite de tiempo y reinicio automático.

export interface PyError { tipo: string; mensaje: string; linea: number | null; traza: string }
export interface PyTest { nombre: string; ok: boolean; mensaje: string }
export interface PyResult { salida: string; error: PyError | null; pruebas: PyTest[] | null; timedOut?: boolean }

type Listener = (status: PyStatus) => void;
export type PyStatus = { state: 'idle' | 'loading' | 'ready' | 'running' | 'error'; text?: string };

const TIME_LIMIT_MS = 6000;

class PythonRunner {
  private worker: Worker | null = null;
  private readyPromise: Promise<void> | null = null;
  private listeners = new Set<Listener>();
  status: PyStatus = { state: 'idle' };
  private seq = 0;

  onStatus(l: Listener) { this.listeners.add(l); l(this.status); return () => { this.listeners.delete(l); }; }
  private setStatus(s: PyStatus) { this.status = s; this.listeners.forEach((l) => l(s)); }

  private start(): Promise<void> {
    if (this.readyPromise) return this.readyPromise;
    this.setStatus({ state: 'loading', text: 'Cargando Python (WebAssembly, ~12 MB la primera vez)…' });
    this.worker = new Worker(new URL('../workers/python.worker.ts', import.meta.url), { type: 'module' });
    this.readyPromise = new Promise((resolve, reject) => {
      const w = this.worker!;
      const onMsg = (ev: MessageEvent) => {
        if (ev.data?.type === 'status') this.setStatus({ state: 'loading', text: ev.data.text });
        if (ev.data?.type === 'ready') { this.setStatus({ state: 'ready', text: `Python ${ev.data.version} listo (aislado en tu navegador)` }); w.removeEventListener('message', onMsg); resolve(); }
        if (ev.data?.type === 'fatal') { this.setStatus({ state: 'error', text: 'No se pudo cargar Python: ' + ev.data.text }); reject(new Error(ev.data.text)); this.reset(); }
      };
      w.addEventListener('message', onMsg);
      w.addEventListener('error', (e) => { this.setStatus({ state: 'error', text: 'Error al iniciar Python: ' + e.message }); reject(e); this.reset(); });
    });
    return this.readyPromise;
  }

  private reset() {
    this.worker?.terminate();
    this.worker = null;
    this.readyPromise = null;
  }

  preload() { this.start().catch(() => {}); }

  async run(code: string, opts: { stdin?: string[]; tests?: string; useDb?: boolean } = {}): Promise<PyResult> {
    await this.start();
    const id = ++this.seq;
    this.setStatus({ state: 'running', text: 'Ejecutando…' });
    return new Promise((resolve) => {
      const w = this.worker!;
      const timer = setTimeout(() => {
        w.removeEventListener('message', onMsg);
        this.reset();
        this.setStatus({ state: 'idle', text: 'Ejecución detenida por tiempo' });
        resolve({ salida: '', error: { tipo: 'TiempoExcedido', mensaje: `Tu programa tardó más de ${TIME_LIMIT_MS / 1000} segundos y se detuvo. Suele indicar un bucle infinito o un input() esperando datos.`, linea: null, traza: '' }, pruebas: null, timedOut: true });
      }, TIME_LIMIT_MS);
      const onMsg = (ev: MessageEvent) => {
        if (ev.data?.type !== 'result' || ev.data.id !== id) return;
        clearTimeout(timer);
        w.removeEventListener('message', onMsg);
        this.setStatus({ state: 'ready', text: 'Python listo' });
        resolve({ salida: ev.data.salida ?? '', error: ev.data.error ?? null, pruebas: ev.data.pruebas ?? null });
      };
      w.addEventListener('message', onMsg);
      w.postMessage({ type: 'run', id, code, stdin: opts.stdin ?? [], tests: opts.tests ?? null, useDb: !!opts.useDb });
    });
  }
}

export const python = new PythonRunner();

/** Explicaciones de errores de Python para principiantes (modo sin IA). */
export function explainPythonError(e: PyError): string {
  const where = e.linea ? ` en la línea ${e.linea}` : '';
  const m: Record<string, string> = {
    SyntaxError: `Python no pudo entender la estructura del código${where}. Revisa: comillas o paréntesis sin cerrar, dos puntos (:) al final de if/for/def, o = donde va ==.`,
    IndentationError: `La sangría (espacios al inicio de la línea)${where} no es coherente. Dentro de un if, for o def, las líneas deben empezar con 4 espacios más que la línea que abre el bloque.`,
    NameError: `Usaste un nombre que Python no conoce${where}. ¿Lo escribiste exactamente igual (mayúsculas incluidas)? ¿Lo creaste antes de usarlo? ¿Faltan comillas si era un texto?`,
    TypeError: `Mezclaste tipos de datos incompatibles${where}. Ejemplo típico: sumar texto con número ("5" + 3). Convierte con int() o str(), o usa una f-string.`,
    ValueError: `El tipo es correcto pero el valor no sirve${where}. Ejemplo: int("hola"): "hola" no representa un número.`,
    ZeroDivisionError: `Dividiste por cero${where}. Verifica el divisor antes de dividir.`,
    IndexError: `Pediste una posición que no existe en una lista${where}. Recuerda que se cuenta desde 0.`,
    KeyError: `Pediste una clave que no existe en un diccionario${where}. Usa .get(clave, valor_por_defecto) si puede faltar.`,
    AttributeError: `Ese valor no tiene el método o atributo que usaste${where}. Revisa el tipo del valor y la ortografía.`,
    EOFError: 'El programa pidió más datos con input() de los que el ejercicio entrega. Revisa cuántas veces llamas a input().',
    ErrorSQL: `La base de datos rechazó la consulta${where}: ${e.mensaje}. Si apareció tras una comilla en los datos, es justamente el síntoma de una consulta construida por concatenación.`,
    TiempoExcedido: e.mensaje,
    ModuleNotFoundError: `Ese módulo no está disponible en este Python aislado${where}. El entorno incluye la biblioteca estándar, sin paquetes externos ni acceso a red.`,
  };
  return m[e.tipo] ?? `Ocurrió un error de tipo ${e.tipo}${where}: ${e.mensaje}`;
}
