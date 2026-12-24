/**
 * Sincronización entre dispositivos (celular ↔ computador).
 *
 * Dentro de claude.ai la página puede guardar datos en la cuenta de quien la abre (capacidad
 * `db`). Cada persona tiene su carpeta privada `data/users/<id>/` que nadie más puede leer,
 * ni siquiera quien publicó la página. Allí se guardan:
 *   - `core`   — lecciones, conceptos, ajustes, racha, partida en curso…
 *   - `errors` — el historial de errores (en su propio documento por tamaño),
 *   - `g-<id>` — una partida terminada por documento.
 * Fuera de claude.ai (o sin sesión iniciada) todo sigue funcionando solo con este navegador.
 *
 * Nunca se escribe antes de haber leído lo que ya hay guardado, y cada cambio se combina con
 * lo del otro dispositivo (merge.ts), así que jugar en el celular no borra lo hecho en el computador.
 */
import { useSyncExternalStore } from 'react';
import { getProgress, migrate, onLocalChange, replaceState, type ErrorEntry, type GameRecord, type Progress } from './store';
import { mergeProgress, pruneBeforeReset, sameProgress, stable } from './merge';
import { capability } from '../tutor/voice';

export type SyncStatus = 'local' | 'off' | 'conectando' | 'ok' | 'guardando' | 'sin-conexion' | 'error';
interface State { status: SyncStatus; detail: string; at: string }

let st: State = { status: 'local', detail: '', at: '' };
const subs = new Set<() => void>();
function set(status: SyncStatus, detail = '') {
  st = { status, detail, at: status === 'ok' ? new Date().toISOString() : st.at };
  subs.forEach((s) => s());
}
export function getSyncState(): State { return st; }
export function useSync(): State {
  return useSyncExternalStore((cb) => { subs.add(cb); return () => subs.delete(cb); }, () => st, () => st);
}

/* eslint-disable @typescript-eslint/no-explicit-any */
type Db = any;

const MAX_DOC = 230_000; // los documentos admiten 256 KiB; se deja margen
const SEG = /^[A-Za-z0-9_\-.~:@+]+$/;

/** Separa el progreso en los documentos que se guardan. */
export function toDocs(p: Progress): Record<string, Record<string, unknown>> {
  const { games, errors, ...core } = p;
  const items: ErrorEntry[] = [...errors];
  while (items.length && stable({ items }).length > MAX_DOC) items.pop(); // quedan los más recientes
  const docs: Record<string, Record<string, unknown>> = { core: core as Record<string, unknown>, errors: { items } };
  for (const g of games) if (SEG.test(g.id)) docs[`g-${g.id}`] = g as unknown as Record<string, unknown>;
  return docs;
}

/** Reconstruye el progreso a partir de los documentos leídos. */
export function fromDocs(docs: Record<string, Record<string, unknown>>): Progress | null {
  if (!docs.core) return null;
  const games = Object.entries(docs).filter(([k]) => k.startsWith('g-')).map(([, v]) => v as unknown as GameRecord);
  const errors = (docs.errors?.items as ErrorEntry[] | undefined) ?? [];
  return pruneBeforeReset(migrate({ ...(docs.core as Partial<Progress>), games, errors }));
}

interface Session { db: Db; base: string; unsub: () => void; offLocal: () => void; remote: Map<string, string>; confirmed: boolean; timer?: ReturnType<typeof setTimeout>; push?: ReturnType<typeof setTimeout>; writing: boolean; again: boolean; dead: boolean }
let session: Session | null = null;
let starting = false;

export async function startSync(): Promise<void> {
  if (session || starting) return;
  if (typeof window === 'undefined' || !window.claude) { set('local'); return; }
  if (!getProgress().settings.sync) { set('off'); return; }
  starting = true;
  set('conectando');
  try {
    const [db, user] = await Promise.all([capability('db', 60_000), capability('user', 60_000)]);
    const id: string | null = db && user ? await Promise.resolve(user.id()).catch(() => null) : null;
    if (!db || !id) { set('local', 'Para sincronizar hay que abrir la página en claude.ai con tu sesión iniciada.'); return; }
    if (!getProgress().settings.sync) { set('off'); return; }
    const base = `data/users/${id}`;
    const s: Session = { db, base, unsub: () => {}, offLocal: () => {}, remote: new Map(), confirmed: false, writing: false, again: false, dead: false };
    session = s;
    s.timer = setTimeout(() => { if (!s.confirmed && !s.dead) set('sin-conexion', 'Todavía no se pudo leer tu progreso guardado. Lo de este dispositivo sigue a salvo.'); }, 10_000);
    s.offLocal = onLocalChange(() => schedule(s));
    s.unsub = db.collection(base).onSnapshot(
      (snap: any) => onRemote(s, snap),
      (e: any) => { if (s.dead) return; clearTimeout(s.timer); set(e?.code === 'revoked' || e?.code === 'not_granted' ? 'local' : 'error', 'Se perdió la conexión con tu cuenta; el progreso sigue guardado en este dispositivo.'); stop(false); },
    );
  } finally { starting = false; }
}

function onRemote(s: Session, snap: any) {
  if (s.dead) return;
  const docs: Record<string, Record<string, unknown>> = {};
  for (const d of snap.docs ?? []) if (d.exists) docs[d.id] = d.data() as Record<string, unknown>;
  s.remote = new Map(Object.entries(docs).map(([k, v]) => [k, stable(v)]));
  const remote = fromDocs(docs);
  const local = getProgress();
  const merged = remote ? mergeProgress(local, remote) : local;
  if (!sameProgress(merged, local)) replaceState(merged);
  if (!snap.metadata?.fromCache) {
    if (!s.confirmed) { s.confirmed = true; clearTimeout(s.timer); }
    if (!s.writing) set('ok');
    schedule(s, 300);
  }
}

function schedule(s: Session, ms = 1500) {
  if (s.dead || !s.confirmed) return; // nunca se escribe sin haber leído antes lo guardado
  clearTimeout(s.push);
  s.push = setTimeout(() => void push(s), ms);
}

async function push(s: Session) {
  if (s.dead) return;
  if (s.writing) { s.again = true; return; }
  s.writing = true;
  try {
    const want = toDocs(getProgress());
    const col = s.db.collection(s.base);
    // el núcleo va al final: así otro dispositivo nunca ve un núcleo nuevo con partidas o errores viejos
    const changed = Object.keys(want).filter((k) => s.remote.get(k) !== stable(want[k])).sort((x, y) => (x === 'core' ? 1 : y === 'core' ? -1 : 0));
    const gone = [...s.remote.keys()].filter((k) => k.startsWith('g-') && !(k in want));
    if (changed.length || gone.length) set('guardando');
    for (const k of gone) { await withRetry(() => col.doc(k).delete()); s.remote.delete(k); }
    for (const k of changed) { // de uno en uno: una sola escritura a la vez por documento
      await withRetry(() => col.doc(k).set(want[k]));
      s.remote.set(k, stable(want[k]));
    }
    set('ok');
  } catch (e) {
    const code = (e as { code?: string })?.code;
    if (code === 'quota_exceeded') set('error', 'La base de datos de la página está llena: tu progreso sigue en este dispositivo.');
    else if (code === 'invalid_argument') { set('error', 'Tu cuenta no tiene permiso para guardar aquí; el progreso queda en este dispositivo.'); stop(false); }
    else if (code === 'revoked' || code === 'not_granted') { set('local'); stop(false); }
    else set('sin-conexion', 'No se pudo guardar ahora; se reintentará con tu próximo cambio.');
  } finally {
    s.writing = false;
    if (s.again && !s.dead) { s.again = false; schedule(s, 500); }
  }
}

async function withRetry<T>(fn: () => Promise<T>): Promise<T> {
  try { return await fn(); } catch (e) {
    if ((e as { code?: string })?.code !== 'unavailable') throw e;
    await new Promise((r) => setTimeout(r, 400 + Math.random() * 800));
    return fn();
  }
}

export function stop(markOff = true) {
  const s = session;
  if (!s) return;
  s.dead = true;
  clearTimeout(s.timer); clearTimeout(s.push);
  try { s.unsub(); } catch { /* ya cerrada */ }
  s.offLocal();
  session = null;
  if (markOff) set('off');
}

/** Activa o desactiva según el ajuste «sync» (se llama al cambiarlo). */
export function applySyncSetting() {
  if (getProgress().settings.sync) void startSync(); else stop(true);
}

/** Solo para pruebas. */
export function __resetSync() { stop(false); st = { status: 'local', detail: '', at: '' }; }
