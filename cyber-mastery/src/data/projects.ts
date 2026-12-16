// Proyectos de portafolio. Cada uno con objetivos, requisitos, pasos, pruebas y criterios de evaluación.

export interface Project {
  id: string;
  title: string;
  level: 'Inicial' | 'Intermedio' | 'Avanzado';
  requires: string[];
  goal: string;
  knowledge: string[];
  steps: string[];
  criteria: string[];
  /** Si existe, el proyecto se puede desarrollar y validar en el editor integrado. */
  starter?: string;
  tests?: string;
  status: 'disponible' | 'planificado';
}

const LOG_SAMPLE = `Dec 15 02:10:01 tiendalab sshd[2390]: Failed password for root from 203.0.113.45 port 40011 ssh2
Dec 15 02:10:03 tiendalab sshd[2390]: Failed password for root from 203.0.113.45 port 40013 ssh2
Dec 15 02:10:09 tiendalab sshd[2391]: Failed password for invalid user oracle from 203.0.113.45 port 40022 ssh2
Dec 15 02:11:02 tiendalab sshd[2396]: Failed password for root from 198.51.100.77 port 61000 ssh2
Dec 15 02:12:44 tiendalab sshd[2401]: Accepted password for soporte from 203.0.113.45 port 40107 ssh2
Dec 15 08:31:00 tiendalab sshd[2601]: Accepted publickey for deploy from 10.0.0.5 port 50300 ssh2`;

export const PROJECTS: Project[] = [
  {
    id: 'p-logs', title: 'Analizador de registros SSH con Python', level: 'Inicial', status: 'disponible',
    requires: ['py-funciones'],
    goal: 'Construir una función que lea líneas de un registro de autenticación y cuente los intentos fallidos por dirección IP, marcando como sospechosas las IP con 3 o más fallos.',
    knowledge: ['Condicionales, bucles y funciones en Python (lecciones de la Fase 2)', 'split() para cortar líneas de texto', 'Diccionarios básicos (se introducen aquí)'],
    steps: [
      'Recorre cada línea de `registro.splitlines()` con un bucle `for linea in ...:`.',
      'Si la línea contiene "Failed password", obtén la IP: está justo después de la palabra "from". Pista: `partes = linea.split()` y `partes[partes.index("from") + 1]`.',
      'Usa un diccionario `conteo = {}` para sumar: `conteo[ip] = conteo.get(ip, 0) + 1`.',
      'La función `ips_sospechosas(registro, umbral=3)` debe devolver una lista ORDENADA con las IP cuyo conteo sea >= umbral.',
      'Prueba tu función con el registro de ejemplo y con casos borde (registro vacío).',
    ],
    criteria: ['Cuenta correctamente cada IP', 'Respeta el umbral (>=)', 'Funciona con un registro vacío', 'Código legible, con nombres claros y comentarios'],
    starter: `REGISTRO = """${LOG_SAMPLE}"""

def contar_fallos(registro):
    conteo = {}
    # Recorre las líneas y suma los fallos por IP
    return conteo

def ips_sospechosas(registro, umbral=3):
    conteo = contar_fallos(registro)
    # Devuelve la lista ordenada de IP con conteo >= umbral
    return []

print(contar_fallos(REGISTRO))
print(ips_sospechosas(REGISTRO))
`,
    tests: `# test: cuenta los fallos por IP
c = contar_fallos(REGISTRO)
assert c.get("203.0.113.45") == 3, f"203.0.113.45 debería tener 3 fallos, tiene {c.get('203.0.113.45')}"
assert c.get("198.51.100.77") == 1, f"198.51.100.77 debería tener 1 fallo, tiene {c.get('198.51.100.77')}"
# test: no cuenta los accesos exitosos
assert "10.0.0.5" not in contar_fallos(REGISTRO), "10.0.0.5 solo tiene accesos exitosos"
# test: detecta las IP sospechosas
assert ips_sospechosas(REGISTRO) == ["203.0.113.45"], f"Se obtuvo {ips_sospechosas(REGISTRO)}"
# test: respeta el umbral
assert ips_sospechosas(REGISTRO, 1) == ["198.51.100.77", "203.0.113.45"], f"Con umbral 1: {ips_sospechosas(REGISTRO, 1)}"
# test: registro vacío
assert ips_sospechosas("") == [] and contar_fallos("") == {}`,
  },
  { id: 'p-integridad', title: 'Verificador local de integridad de archivos', level: 'Intermedio', status: 'planificado', requires: ['py-bucles'], goal: 'Calcular hashes SHA-256 de un conjunto de archivos, guardar una línea base y detectar cambios.', knowledge: ['Bucles', 'Archivos', 'hashlib', 'Integridad'], steps: ['Recorrer una carpeta', 'Calcular SHA-256 por archivo', 'Guardar la línea base en JSON', 'Comparar y reportar agregados, modificados y eliminados'], criteria: ['Detecta los tres tipos de cambio', 'No sigue enlaces fuera de la carpeta', 'Informe legible'] },
  { id: 'p-auth', title: 'Aplicación web con autenticación segura', level: 'Avanzado', status: 'planificado', requires: ['sqli'], goal: 'Construir un inicio de sesión con hash de contraseñas (Argon2/bcrypt), sesiones seguras, limitación de intentos y consultas parametrizadas.', knowledge: ['HTTP, cookies y sesiones', 'SQL parametrizado', 'Almacenamiento de contraseñas'], steps: ['Modelo de datos', 'Registro con hash', 'Inicio de sesión y sesión en servidor', 'Limitación de intentos', 'Pruebas de seguridad'], criteria: ['Sin contraseñas en texto plano', 'Cookies HttpOnly, Secure, SameSite', 'Pruebas automáticas'] },
  { id: 'p-permisos', title: 'Sistema educativo de gestión de permisos', level: 'Intermedio', status: 'planificado', requires: ['permisos'], goal: 'Modelar usuarios, roles y permisos (RBAC) y verificar decisiones de autorización.', knowledge: ['Autorización', 'Mínimo privilegio', 'Diccionarios'], steps: ['Definir roles', 'Asignar permisos', 'Función autorizar(usuario, accion, recurso)', 'Pruebas de casos límite'], criteria: ['Deniega por defecto', 'Cubre casos límite', 'Registro de decisiones'] },
  { id: 'p-dashboard', title: 'Dashboard de eventos de seguridad', level: 'Avanzado', status: 'planificado', requires: ['logs'], goal: 'Visualizar eventos sintéticos por tipo, origen y hora, con alertas.', knowledge: ['Análisis de registros', 'Visualización', 'Correlación'], steps: ['Normalizar eventos', 'Agregaciones', 'Gráficos', 'Reglas de alerta'], criteria: ['Datos sintéticos', 'Reglas documentadas', 'Sin falsos positivos evidentes'] },
  { id: 'p-red', title: 'Laboratorio de redes virtuales', level: 'Intermedio', status: 'planificado', requires: ['ip'], goal: 'Diseñar una red segmentada (usuarios, servidores, DMZ) en el simulador y justificar reglas de firewall.', knowledge: ['Subredes', 'Routers', 'Firewalls'], steps: ['Plan de direccionamiento', 'Topología', 'Reglas', 'Pruebas de conectividad permitida y denegada'], criteria: ['Direccionamiento sin solapamientos', 'Mínimo privilegio en reglas'] },
  { id: 'p-alertas', title: 'Sistema de alertas sobre registros sintéticos', level: 'Intermedio', status: 'planificado', requires: ['logs'], goal: 'Generar alertas a partir de reglas (fuerza bruta, accesos fuera de horario, sudo inusual).', knowledge: ['Python', 'Expresiones regulares', 'Detección'], steps: ['Parser de registros', 'Motor de reglas', 'Pruebas con escenarios'], criteria: ['Reglas probadas con casos positivos y negativos'] },
  { id: 'p-informe', title: 'Informe profesional de vulnerabilidades', level: 'Intermedio', status: 'planificado', requires: ['metodologia'], goal: 'Redactar el informe técnico y ejecutivo de la Misión 6.', knowledge: ['Metodología', 'Riesgo', 'Comunicación'], steps: ['Resumen ejecutivo', 'Hallazgos', 'Evidencias', 'Remediación', 'Anexos'], criteria: ['Claridad para dos audiencias', 'Severidad justificada'] },
  { id: 'p-hardening', title: 'Fortalecimiento de un Linux de laboratorio', level: 'Avanzado', status: 'planificado', requires: ['permisos'], goal: 'Aplicar y verificar una lista de controles (SSH, permisos, servicios, actualizaciones) en una VM propia.', knowledge: ['Linux', 'Servicios', 'Permisos'], steps: ['Línea base', 'Cambios', 'Verificación', 'Documentación'], criteria: ['Cada cambio verificado', 'Reversible'] },
  { id: 'p-ir', title: 'Plan de respuesta a un incidente simulado', level: 'Intermedio', status: 'planificado', requires: ['logs'], goal: 'Documentar el plan de respuesta del incidente de la Misión 4.', knowledge: ['Respuesta a incidentes', 'Cronologías'], steps: ['Preparación', 'Detección', 'Contención', 'Erradicación', 'Recuperación', 'Lecciones aprendidas'], criteria: ['Cronología completa', 'Acciones priorizadas'] },
  { id: 'p-auditoria', title: 'Auditoría de código y corrección', level: 'Avanzado', status: 'planificado', requires: ['sqli'], goal: 'Revisar una aplicación educativa, encontrar y corregir vulnerabilidades con pruebas de regresión.', knowledge: ['Seguridad de aplicaciones', 'Pruebas'], steps: ['Revisión', 'Hallazgos', 'Correcciones', 'Pruebas'], criteria: ['Cada corrección con su prueba'] },
];
