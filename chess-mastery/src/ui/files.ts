/**
 * Guardar archivos y copiar texto.
 * Dentro de claude.ai la página no puede descargar archivos por su cuenta: se usa la capacidad
 * `downloads`, que muestra una confirmación. Fuera de claude.ai se usa la descarga normal.
 */
import { capability } from '../tutor/voice';

export interface FileResult { ok: boolean; msg: string }

/** Prepara la capacidad al abrir la página (así el clic no espera). */
export function prepareDownloads() { if (typeof window !== 'undefined' && window.claude) void capability('downloads', 8000); }

export async function saveFile(filename: string, data: string): Promise<FileResult> {
  if (typeof window !== 'undefined' && window.claude) {
    const dl = await capability('downloads', 8000);
    if (!dl) return { ok: false, msg: 'Aquí no se pueden descargar archivos. Usa «Copiar» y guarda el texto donde quieras.' };
    try {
      await dl.save({ filename, data });
      return { ok: true, msg: `Guardado: ${filename}` };
    } catch (e) {
      const code = (e as { code?: string })?.code;
      if (code === 'declined') return { ok: false, msg: 'Descarga cancelada.' };
      if (code === 'rate_limited') return { ok: false, msg: 'Ya hay una descarga pendiente de confirmar; inténtalo en un momento.' };
      if (code === 'host_unavailable') return { ok: false, msg: 'Esta app no puede guardar archivos. Usa «Copiar», o abre la página en un navegador o en el computador.' };
      return { ok: false, msg: 'No se pudo descargar. Usa «Copiar» y guarda el texto donde quieras.' };
    }
  }
  try {
    const blob = new Blob([data], { type: filename.endsWith('.json') ? 'application/json' : 'text/plain' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    return { ok: true, msg: `Descargado: ${filename}` };
  } catch { return { ok: false, msg: 'No se pudo descargar. Usa «Copiar».' }; }
}

export async function copyText(text: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* sin permiso de portapapeles */ }
  try {
    const ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch { return false; }
}
