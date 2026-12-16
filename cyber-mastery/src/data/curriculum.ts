import type { Phase, Skill } from '../types';

export const PHASES: Phase[] = [
  {
    id: 'f0', number: 0, title: 'Computación desde cero', short: 'Computación', route: '/academia/f0',
    why: 'Todo lo demás (Linux, programación, redes y seguridad) ocurre dentro de un computador. Si no sabes qué hace la RAM o qué es un archivo, cada tema posterior será memorizar sin entender.',
    syllabus: ['Qué es un computador', 'Hardware y software', 'Procesador, RAM y almacenamiento', 'Sistemas operativos', 'Archivos y carpetas', 'Rutas absolutas y relativas', 'Procesos y servicios', 'Usuarios y permisos', 'Sistemas de archivos', 'Binario, decimal y hexadecimal', 'Bits y bytes', 'Codificación de información', 'Máquinas virtuales', 'Contenedores', 'Windows, Linux y macOS'],
  },
  {
    id: 'f1', number: 1, title: 'Linux y terminal', short: 'Linux', route: '/academia/f1',
    why: 'La mayoría de los servidores de internet y casi todas las herramientas de seguridad funcionan en Linux y se usan desde una terminal.',
    syllabus: ['Qué es una terminal', 'Qué es una shell', 'Ejecutar un comando', 'Navegación entre directorios', 'Crear archivos y carpetas', 'Leer y editar archivos', 'Buscar información (grep, find)', 'Permisos', 'Usuarios y grupos', 'Procesos', 'Variables de entorno', 'Redirecciones', 'Tuberías (pipes)', 'Administración básica', 'Interpretar errores', 'Scripting con Bash'],
  },
  {
    id: 'f2', number: 2, title: 'Programación desde cero', short: 'Programación', route: '/academia/f2',
    why: 'Programar te permite automatizar análisis, entender cómo se construye el software que defiendes y leer el código donde nacen las vulnerabilidades. Orden: Python → Bash → HTML/CSS/JS → SQL → C.',
    syllabus: ['Python: variables y tipos', 'Python: operadores', 'Python: condicionales', 'Python: bucles', 'Python: funciones', 'Python: listas y diccionarios', 'Python: errores y archivos', 'Python: módulos, POO, regex', 'Python: análisis de registros', 'Bash scripting', 'HTML, CSS y JavaScript', 'DOM y eventos', 'SQL: tablas y consultas', 'SQL: consultas parametrizadas', 'C: memoria y punteros (cuando corresponda)'],
  },
  {
    id: 'f3', number: 3, title: 'Redes informáticas', short: 'Redes', route: '/academia/f3',
    why: 'Casi todos los ataques y defensas modernos ocurren a través de una red. Sin entender cómo viaja un paquete no puedes entender un escaneo, un firewall ni un registro de tráfico.',
    syllabus: ['Qué es una red', 'LAN y WAN', 'Cliente y servidor', 'Direcciones IP', 'Direcciones MAC', 'Routers y switches', 'DNS', 'DHCP', 'Subredes', 'Puertos', 'Protocolos', 'Modelo OSI y TCP/IP', 'TCP y UDP', 'HTTP y HTTPS', 'ARP e ICMP', 'NAT, VPN y firewalls', 'TLS', 'Segmentación'],
  },
  {
    id: 'f4', number: 4, title: 'Fundamentos de ciberseguridad', short: 'Ciberseguridad', route: '/academia/f4',
    why: 'Antes de buscar fallos necesitas un vocabulario preciso: qué se protege (CIA), de qué (amenazas), por qué falla (vulnerabilidades) y cuánto importa (riesgo).',
    syllabus: ['Confidencialidad, integridad, disponibilidad', 'Amenaza, vulnerabilidad, riesgo', 'Superficie de ataque', 'Modelado de amenazas', 'Autenticación y autorización', 'Control de acceso y mínimo privilegio', 'Gestión de identidades', 'Contraseñas y hashes', 'Cifrado simétrico y asimétrico', 'Certificados y firmas digitales', 'Gestión de secretos', 'Ingeniería social (prevención)', 'Malware (visión defensiva)', 'Actualizaciones y configuración segura'],
  },
  {
    id: 'f5', number: 5, title: 'Seguridad de aplicaciones web', short: 'Web', route: '/academia/f5',
    why: 'Las aplicaciones web son la superficie de ataque más expuesta de casi cualquier organización. Primero entenderás cómo funcionan, después cómo fallan y cómo se corrigen.',
    syllabus: ['Frontend, backend y base de datos', 'API, peticiones y respuestas', 'Encabezados, cookies, sesiones y tokens', 'Validación de entradas', 'Inyección SQL', 'Cross-Site Scripting', 'CSRF', 'Control de acceso deficiente', 'Autenticación insegura', 'Exposición de información', 'Configuración incorrecta', 'Dependencias vulnerables', 'Riesgos en API', 'Gestión de sesiones', 'Procesamiento de archivos'],
  },
  {
    id: 'f6', number: 6, title: 'Hacking ético y evaluación autorizada', short: 'Evaluación', route: '/academia/f6',
    why: 'Un profesional no "hackea": ejecuta una evaluación con permiso escrito, un alcance definido, evidencias y un informe que ayuda a corregir.',
    syllabus: ['Alcance y autorización', 'Reglas de participación', 'Inventario de activos', 'Reconocimiento en laboratorio', 'Enumeración de servicios simulados', 'Identificación y validación de hallazgos', 'Impacto y clasificación de riesgo', 'Evidencias', 'Remediación e informes', 'Verificación de correcciones', 'Nmap, Wireshark, Burp Suite Community, OWASP ZAP (en laboratorio)'],
  },
  {
    id: 'f7', number: 7, title: 'Blue Team y defensa', short: 'Blue Team', route: '/blue-team',
    why: 'Detectar, investigar y responder es tan importante como prevenir. Aquí aprenderás a leer registros y reconstruir lo que pasó.',
    syllabus: ['Análisis de registros', 'Eventos sospechosos e IoC', 'Correlación', 'Monitorización, IDS y SIEM', 'Respuesta a incidentes', 'Cronologías', 'Contención y recuperación', 'Fortalecimiento', 'Forense digital', 'Inteligencia de amenazas', 'MITRE ATT&CK para detección'],
  },
  {
    id: 'f8', number: 8, title: 'Ciberseguridad avanzada', short: 'Avanzado', route: '/academia/f8',
    why: 'Arquitectura, nube, contenedores, DevSecOps y criptografía aplicada: el nivel donde se combinan todas las fases anteriores.',
    syllabus: ['Arquitectura segura', 'Seguridad de infraestructura y nube', 'Contenedores', 'API avanzada', 'DevSecOps y cadena de suministro', 'Análisis estático y dinámico', 'Modelado avanzado de amenazas', 'Ingeniería inversa educativa', 'Seguridad de memoria', 'Criptografía aplicada', 'Detección de anomalías', 'Gestión de vulnerabilidades', 'Purple Team', 'Informes técnicos y ejecutivos'],
  },
];

export const SKILLS: Skill[] = [
  // Fase 0
  { id: 'hw', name: 'Hardware y software', phase: 'f0', prereqs: [], description: 'Distinguir componentes físicos de programas; CPU, RAM y almacenamiento.' },
  { id: 'binario', name: 'Bits, bytes y bases numéricas', phase: 'f0', prereqs: ['hw'], description: 'Convertir entre binario, decimal y hexadecimal; entender bits y bytes.' },
  { id: 'archivos', name: 'Archivos, carpetas y rutas', phase: 'f0', prereqs: ['hw'], description: 'Sistema operativo, árbol de directorios, rutas absolutas y relativas.' },
  // Fase 1
  { id: 'terminal', name: 'Terminal y shell', phase: 'f1', prereqs: ['archivos'], description: 'Qué es una terminal, una shell y cómo se estructura un comando.' },
  { id: 'navegacion', name: 'Navegación y archivos en Linux', phase: 'f1', prereqs: ['terminal'], description: 'pwd, ls, cd, mkdir, touch, cat, cp, mv, rm.' },
  { id: 'permisos', name: 'Usuarios y permisos', phase: 'f1', prereqs: ['navegacion', 'binario'], description: 'rwx, propietario/grupo/otros, chmod numérico.' },
  { id: 'busqueda', name: 'Búsqueda y tuberías', phase: 'f1', prereqs: ['navegacion'], description: 'grep, find, pipes y redirecciones.' },
  // Fase 2
  { id: 'py-variables', name: 'Python: variables y tipos', phase: 'f2', prereqs: ['terminal'], description: 'Variables, str/int/float/bool, print e input.' },
  { id: 'py-condicionales', name: 'Python: condicionales', phase: 'f2', prereqs: ['py-variables'], description: 'if, elif, else, comparaciones y operadores lógicos.' },
  { id: 'py-bucles', name: 'Python: bucles', phase: 'f2', prereqs: ['py-condicionales'], description: 'for, while, range y recorridos de listas.' },
  { id: 'py-funciones', name: 'Python: funciones', phase: 'f2', prereqs: ['py-bucles'], description: 'def, parámetros, return, valores por defecto y alcance de variables.' },
  { id: 'sql-basico', name: 'SQL básico', phase: 'f2', prereqs: ['py-variables'], description: 'Tablas, registros, SELECT y WHERE.' },
  // Fase 3
  { id: 'red-basica', name: 'Qué es una red', phase: 'f3', prereqs: ['hw'], description: 'Dispositivos, cliente/servidor, paquetes, LAN e internet.' },
  { id: 'ip', name: 'Direcciones IP y subredes', phase: 'f3', prereqs: ['red-basica', 'binario'], description: 'IPv4, máscara, red, host, puerta de enlace.' },
  // Fase 4
  { id: 'cia', name: 'CIA y riesgo', phase: 'f4', prereqs: ['red-basica'], description: 'Confidencialidad, integridad, disponibilidad; amenaza, vulnerabilidad, riesgo.' },
  // Fase 5
  { id: 'sqli', name: 'Inyección SQL', phase: 'f5', prereqs: ['sql-basico', 'py-condicionales', 'cia'], description: 'Origen, verificación controlada y corrección con consultas parametrizadas.' },
  // Fase 6/7 (habilidades de misiones)
  { id: 'logs', name: 'Análisis de registros', phase: 'f7', prereqs: ['busqueda', 'ip'], description: 'Leer registros, filtrar, correlacionar y construir una cronología.' },
  { id: 'metodologia', name: 'Metodología de evaluación', phase: 'f6', prereqs: ['sqli', 'cia'], description: 'Alcance, autorización, hallazgos, severidad, evidencias e informe.' },
];

export const skillById = (id: string) => SKILLS.find((s) => s.id === id);
export const phaseById = (id: string) => PHASES.find((p) => p.id === id);
