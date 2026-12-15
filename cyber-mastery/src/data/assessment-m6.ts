// Datos de la Misión 6: evaluación integral de una aplicación de laboratorio FICTICIA (TiendaLab).
// Todo es simulado: no hay escaneo real. El estudiante analiza evidencia ya recopilada.

export const M6_SCOPE = {
  client: 'TiendaLab (empresa ficticia del laboratorio)',
  inScope: ['tiendalab.lab (aplicación web: inicio de sesión, búsqueda, carrito)', 'api.tiendalab.lab (API de pedidos)'],
  outOfScope: ['pagos.proveedor-externo.lab (pasarela de pagos de un tercero)', 'Ataques de denegación de servicio', 'Ingeniería social al personal'],
  rules: ['Ventana autorizada: 15 al 19 de diciembre, 09:00–18:00', 'Usar solo las cuentas de prueba entregadas', 'Detener la prueba y avisar si se encuentran datos personales reales', 'Contacto de emergencia: responsable de seguridad de TiendaLab'],
};

export type M6Class = 'hallazgo' | 'falso-positivo' | 'fuera-alcance';
export type Severity = 'Crítica' | 'Alta' | 'Media' | 'Baja' | 'Informativa';

export interface Observation {
  id: string;
  title: string;
  evidence: string;
  expected: M6Class;
  /** Severidades aceptables si es un hallazgo. */
  severities?: Severity[];
  why: string;
  remediationKeywords?: string[];
}

export const M6_OBSERVATIONS: Observation[] = [
  {
    id: 'o1', title: 'Inicio de sesión acepta una comilla y una condición OR',
    evidence: "POST /login usuario=admin' -- clave=x → 302 /panel-admin (sesión de administrador)",
    expected: 'hallazgo', severities: ['Crítica', 'Alta'],
    why: 'Inyección SQL verificada: permite entrar como administrador sin clave. Impacto alto (confidencialidad e integridad) y explotación trivial.',
    remediationKeywords: ['parametr', 'prepar'],
  },
  {
    id: 'o2', title: 'El escáner reporta "versión vulnerable de jQuery 1.4"',
    evidence: 'Alerta automática basada en un comentario en /static/README.txt. Al revisar las páginas, cargan /static/jquery-3.7.1.min.js y ningún archivo jQuery 1.4 existe.',
    expected: 'falso-positivo',
    why: 'La alerta se basó en un texto, no en el componente que realmente se usa. Verificado: no hay jQuery 1.4 cargado. Se documenta como falso positivo.',
  },
  {
    id: 'o3', title: 'La pasarela de pagos responde con cabeceras de versión del servidor',
    evidence: 'GET https://pagos.proveedor-externo.lab → Server: Apache/2.4.41',
    expected: 'fuera-alcance',
    why: 'pagos.proveedor-externo.lab pertenece a un tercero y está expresamente FUERA del alcance. No se prueba ni se reporta como hallazgo; a lo sumo se menciona al cliente para que lo coordine con su proveedor.',
  },
  {
    id: 'o4', title: 'La API devuelve pedidos de otros clientes cambiando el número',
    evidence: 'Con la cuenta de prueba "cliente1": GET /api/pedidos/1002 (propio) → 200. GET /api/pedidos/1003 (de otro cliente) → 200 con nombre y dirección ficticios.',
    expected: 'hallazgo', severities: ['Alta', 'Crítica'],
    why: 'Control de acceso roto (IDOR / OWASP A01): cualquier cliente puede leer pedidos ajenos. Expone datos personales: impacto alto en confidencialidad.',
    remediationKeywords: ['autoriz', 'propietario', 'dueño', 'pertenece', 'verificar'],
  },
  {
    id: 'o5', title: 'Mensajes de error distintos para usuario inexistente y clave incorrecta',
    evidence: 'usuario=nadie → "El usuario no existe". usuario=ana clave=x → "Clave incorrecta".',
    expected: 'hallazgo', severities: ['Baja', 'Media'],
    why: 'Enumeración de usuarios: permite saber qué cuentas existen. Facilita ataques de adivinación, pero por sí solo tiene impacto limitado: severidad baja o media.',
    remediationKeywords: ['genéric', 'generic', 'mismo mensaje', 'igual'],
  },
  {
    id: 'o6', title: 'Cookie de sesión sin atributo HttpOnly',
    evidence: 'Set-Cookie: sesion=7f9c...; Path=/; Secure',
    expected: 'hallazgo', severities: ['Baja', 'Media'],
    why: 'Sin HttpOnly, un script inyectado (XSS) podría leer la cookie de sesión. No es explotable por sí sola: es una medida de defensa en profundidad, severidad baja o media.',
    remediationKeywords: ['httponly'],
  },
];

export const M6_CLASS_LABEL: Record<M6Class, string> = {
  'hallazgo': 'Hallazgo (vulnerabilidad verificada)',
  'falso-positivo': 'Falso positivo',
  'fuera-alcance': 'Fuera de alcance',
};
export const SEVERITIES: Severity[] = ['Crítica', 'Alta', 'Media', 'Baja', 'Informativa'];
