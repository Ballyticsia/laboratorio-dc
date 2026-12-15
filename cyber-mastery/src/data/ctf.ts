// Desafíos CTF educativos, resolubles íntegramente dentro de la plataforma.
// Las respuestas se comparan por su hash SHA-256 (para que no aparezcan en texto claro en la interfaz).

export interface CtfChallenge {
  id: string;
  title: string;
  category: 'Codificación' | 'Linux' | 'Registros' | 'Redes' | 'Web';
  points: number;
  statement: string;
  data?: string;
  hints: string[];
  /** SHA-256 en hex de la respuesta normalizada (minúsculas, sin espacios al inicio/fin). */
  answerHash: string;
  learn: string;
  where?: { label: string; route: string };
}

export const CTF: CtfChallenge[] = [
  {
    id: 'ctf-hex', title: 'Mensaje en hexadecimal', category: 'Codificación', points: 50,
    statement: 'Un registro contiene este texto codificado en hexadecimal (cada par de dígitos es un byte ASCII). Decodifícalo. La respuesta es la palabra resultante.',
    data: '63 6f 6e 66 69 61 6e 7a 61',
    hints: ['Cada par hex es un número de 0 a 255. Por ejemplo 63 hex = 99 decimal.', 'En ASCII, 97 = a, 98 = b, 99 = c…', 'Usa el simulador de bits de la lección de binario para convertir cada byte.'],
    answerHash: '',
    learn: 'Codificar NO es cifrar: cualquiera puede revertir una codificación. Los analistas reconocen hex y Base64 a simple vista.',
    where: { label: 'Lección: Bits y bytes', route: '/leccion/f0-binario' },
  },
  {
    id: 'ctf-b64', title: 'Base64 en una cookie', category: 'Web', points: 75,
    statement: 'Una aplicación de laboratorio guarda en una cookie el valor siguiente. Decodifícalo (Base64) y escribe el valor del campo "rol".',
    data: 'eyJ1c3VhcmlvIjoiYW5hIiwicm9sIjoibGVjdG9yIn0=',
    hints: ['Base64 representa bytes usando 64 caracteres; el = final es relleno.', 'Puedes decodificarlo con Python en el Editor: import base64; print(base64.b64decode("...").decode())', 'El resultado es un JSON con dos campos.'],
    answerHash: '',
    learn: 'Si una aplicación confía en una cookie que el usuario puede leer y modificar (por ejemplo cambiando "lector" por "admin"), tiene un fallo de control de acceso. Los datos de sesión deben guardarse en el servidor o firmarse.',
    where: { label: 'Editor de código', route: '/editor' },
  },
  {
    id: 'ctf-oculto', title: 'Lo oculto no está protegido', category: 'Linux', points: 50,
    statement: 'En la Terminal interactiva, dentro de tu carpeta personal, hay un archivo oculto. Su primera palabra es la respuesta.',
    hints: ['ls no muestra los archivos que empiezan con punto.', 'ls -a', 'cat .oculto'],
    answerHash: '',
    learn: 'Ocultar archivos no es un control de seguridad. La protección real son los permisos y el cifrado.',
    where: { label: 'Terminal', route: '/terminal' },
  },
  {
    id: 'ctf-fallidos', title: '¿Quién toca la puerta?', category: 'Registros', points: 75,
    statement: 'En la Terminal interactiva, revisa /var/log/auth.log. ¿Desde qué IP se hicieron los intentos fallidos de inicio de sesión?',
    hints: ['grep Failed /var/log/auth.log', 'La IP aparece después de "from".'],
    answerHash: '',
    learn: 'Filtrar registros con grep es la base de la detección de fuerza bruta. 203.0.113.0/24 está reservada para documentación (RFC 5737): en el curso representa atacantes ficticios.',
    where: { label: 'Terminal', route: '/terminal' },
  },
  {
    id: 'ctf-subred', title: 'Fuera del alcance', category: 'Redes', points: 100,
    statement: 'El alcance autorizado es 10.20.30.64/27. ¿Cuál es la ÚLTIMA dirección IP de host utilizable dentro del alcance?',
    hints: ['/27 deja 5 bits de host: 32 direcciones.', 'La red empieza en .64; el broadcast es .64 + 32 − 1.', 'El último host es el broadcast − 1.'],
    answerHash: '',
    learn: 'Calcular con precisión el alcance evita analizar sistemas no autorizados, lo que tiene consecuencias legales y contractuales.',
    where: { label: 'Lección: Direcciones IP', route: '/leccion/f3-ip' },
  },
  {
    id: 'ctf-sqli', title: 'La comilla delatora', category: 'Web', points: 100,
    statement: 'En la demostración de inyección SQL (lección de Fase 5), entra como el usuario administrador SIN conocer su clave usando la aplicación vulnerable del laboratorio. El mensaje de bienvenida incluye un código: esa es la respuesta.',
    hints: ['La consulta compara usuario y clave.', 'Una comilla cierra el texto y -- comenta el resto.', "Prueba como usuario: admin' --"],
    answerHash: '',
    learn: 'Luego corrige el código en la misma lección: la verificación sin corrección no termina el trabajo.',
    where: { label: 'Lección: Inyección SQL', route: '/leccion/f5-sqli' },
  },
];

/** Respuestas en claro para calcular los hashes al cargar. No es un mecanismo de secreto (están en el código descargado):
 *  solo evita que la respuesta aparezca en la interfaz. Un CTF competitivo validaría en el servidor. */
const PLAIN: Record<string, string> = {
  'ctf-hex': 'confianza',
  'ctf-b64': 'lector',
  'ctf-oculto': 'los',
  'ctf-fallidos': '203.0.113.77',
  'ctf-subred': '10.20.30.94',
  'ctf-sqli': 'lab-flag-sqli-7f3a',
};

export async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

let ready: Promise<void> | null = null;
export function prepareCtf(): Promise<void> {
  if (!ready) ready = Promise.all(CTF.map(async (c) => { c.answerHash = await sha256Hex(PLAIN[c.id]); })).then(() => undefined);
  return ready;
}

export async function checkFlag(id: string, answer: string): Promise<boolean> {
  await prepareCtf();
  const c = CTF.find((x) => x.id === id);
  if (!c) return false;
  return (await sha256Hex(answer.trim().toLowerCase())) === c.answerHash;
}
