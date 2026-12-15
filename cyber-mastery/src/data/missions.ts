// Misiones de laboratorio: cada una tiene objetivos, prerrequisitos, material, pistas y validación automática.

export interface Mission {
  id: string;
  number: number;
  title: string;
  story: string;
  objectives: string[];
  requires: string[]; // habilidades
  skill: string; // habilidad que refuerza al completarla
  material: { label: string; route: string }[];
  hints: string[];
  kind: 'terminal' | 'code' | 'network' | 'incident' | 'sqli' | 'assessment';
  difficulty: 'Inicial' | 'Básica' | 'Intermedia' | 'Avanzada';
}

export const MISSIONS: Mission[] = [
  {
    id: 'm1', number: 1, title: 'Mi primera terminal', kind: 'terminal', difficulty: 'Inicial', skill: 'navegacion', requires: ['terminal'],
    story: 'Acabas de recibir acceso a un servidor de laboratorio. Tu supervisora te pide que prepares una carpeta para tu primera misión y dejes constancia de que estás lista/o.',
    objectives: ['Averiguar dónde estás (pwd)', 'Entrar a la carpeta proyectos', 'Crear la carpeta mision1', 'Crear mision1/informe.txt con la palabra "completado"'],
    material: [{ label: 'Lección: Tu primera terminal', route: '/leccion/f1-terminal' }, { label: 'Lección: Navegar y crear archivos', route: '/leccion/f1-navegacion' }],
    hints: ['Empieza con pwd y ls para orientarte.', 'cd proyectos te lleva a la carpeta.', 'mkdir mision1 crea la carpeta.', 'echo completado > mision1/informe.txt crea el archivo con el texto.'],
  },
  {
    id: 'm2', number: 2, title: 'Mi primer programa', kind: 'code', difficulty: 'Inicial', skill: 'py-variables', requires: ['py-variables'],
    story: 'El equipo de soporte necesita una pequeña herramienta: recibe el nombre de un servidor y la cantidad de núcleos, y debe responder con una línea de inventario.',
    objectives: ['Leer el nombre del servidor con input()', 'Leer la cantidad de núcleos y convertirla a entero', 'Mostrar: INVENTARIO: <nombre> tiene <n> núcleos (<n*2> hilos)'],
    material: [{ label: 'Lección: Python variables', route: '/leccion/f2-variables' }],
    hints: ['Necesitas dos input().', 'La cantidad de núcleos debe pasar por int() para poder multiplicarla.', 'Usa una f-string: f"INVENTARIO: {nombre} tiene {n} núcleos ({n*2} hilos)"'],
  },
  {
    id: 'm3', number: 3, title: 'Comprender una red', kind: 'network', difficulty: 'Básica', skill: 'ip', requires: ['ip'],
    story: 'La oficina reporta dos problemas: PC-Ana no puede llegar al servidor de la intranet y PC-Beto no puede ni siquiera abrir intranet.lab. Diagnostica y corrige la red del laboratorio.',
    objectives: ['Lograr que PC-Ana haga ping a 10.10.0.80', 'Lograr que PC-Beto cargue http://intranet.lab', 'Entender en qué paso fallaba cada comunicación'],
    material: [{ label: 'Lección: ¿Qué es una red?', route: '/leccion/f3-red' }, { label: 'Lección: Direcciones IP', route: '/leccion/f3-ip' }],
    hints: ['Ejecuta primero las pruebas y lee en qué paso se detiene el paquete.', 'Revisa si todos los equipos están conectados con un cable (enlace).', 'Compara la red de PC-Beto con la de su puerta de enlace y la del resto de la LAN.'],
  },
  {
    id: 'm4', number: 4, title: 'Investigar un incidente', kind: 'incident', difficulty: 'Intermedia', skill: 'logs', requires: ['ip', 'navegacion'],
    story: 'Alerta del lunes: el servidor web del laboratorio "TiendaLab" mostró actividad extraña durante la madrugada. Tienes los registros sintéticos de autenticación y del servidor web. Descubre qué pasó.',
    objectives: ['Identificar la IP de origen del ataque', 'Determinar qué cuenta fue comprometida', 'Establecer la hora del primer acceso exitoso del atacante', 'Identificar qué hizo después de entrar', 'Proponer medidas de contención'],
    material: [{ label: 'Lección: Permisos en Linux', route: '/leccion/f1-permisos' }, { label: 'Glosario: Riesgo', route: '/glosario?t=riesgo' }],
    hints: ['Filtra por "Failed": ¿desde qué IP se repiten?', 'Busca un "Accepted" desde esa misma IP.', 'Después del acceso, revisa los comandos registrados por sudo y los archivos tocados.'],
  },
  {
    id: 'm5', number: 5, title: 'Corregir una aplicación insegura', kind: 'sqli', difficulty: 'Intermedia', skill: 'sqli', requires: ['sql-basico', 'py-condicionales', 'cia'],
    story: 'El equipo de desarrollo de TiendaLab te pide revisar su inicio de sesión antes de publicarlo. Tienes autorización escrita para probarlo en el entorno de laboratorio.',
    objectives: ['Localizar la validación insuficiente', 'Verificar el hallazgo con una prueba mínima', 'Explicar el riesgo', 'Corregir el código con consultas parametrizadas', 'Verificar con pruebas automáticas que la corrección funciona'],
    material: [{ label: 'Lección: Inyección SQL', route: '/leccion/f5-sqli' }, { label: 'Lección: SQL', route: '/leccion/f2-sql' }],
    hints: ['Usa la vista de la aplicación para observar la consulta generada.', 'La comilla simple es la primera señal.', 'La corrección no es filtrar caracteres, es separar estructura y datos.'],
  },
  {
    id: 'm6', number: 6, title: 'Evaluación integral de seguridad', kind: 'assessment', difficulty: 'Avanzada', skill: 'metodologia', requires: ['sqli', 'ip'],
    story: 'Tienes un contrato (ficticio) para evaluar TiendaLab. El documento de alcance define qué puedes revisar. Analiza la evidencia recopilada, separa hallazgos reales de falsos positivos y de elementos fuera de alcance, y entrega un informe de remediación.',
    objectives: ['Leer el alcance y las reglas de participación', 'Clasificar cada observación: hallazgo, falso positivo o fuera de alcance', 'Asignar severidad justificada a los hallazgos', 'Escribir recomendaciones de remediación', 'Generar el informe final'],
    material: [{ label: 'Seguridad ofensiva autorizada', route: '/ofensiva' }, { label: 'Lección: CIA y riesgo', route: '/leccion/f4-cia' }],
    hints: ['Antes de clasificar, revisa si el activo está dentro del alcance.', 'Un falso positivo es una alerta que, al verificarla, no corresponde a una vulnerabilidad real.', 'La severidad depende del impacto y la facilidad de explotación en ESTE contexto.'],
  },
  {
    id: 'm7', number: 7, title: 'Rastro en los registros', kind: 'terminal', difficulty: 'Básica', skill: 'busqueda', requires: ['navegacion'],
    story: 'Antes de usar herramientas sofisticadas, un analista domina la terminal. Encuentra en /var/log/auth.log los intentos fallidos de inicio de sesión y cuéntalos.',
    objectives: ['Filtrar las líneas con "Failed" en /var/log/auth.log', 'Contar cuántas hay'],
    material: [{ label: 'Terminal interactiva', route: '/terminal' }],
    hints: ['grep busca texto dentro de archivos.', 'grep -c cuenta las coincidencias; también puedes usar | wc -l.'],
  },
];

export const missionById = (id: string) => MISSIONS.find((m) => m.id === id);

export const MISSION2_TESTS = `# test: con web01 y 4
assert ejecutar(["web01", "4"]).strip().endswith("INVENTARIO: web01 tiene 4 núcleos (8 hilos)"), "Salida: " + ejecutar(["web01", "4"]).strip()
# test: con db-prod y 16
assert ejecutar(["db-prod", "16"]).strip().endswith("INVENTARIO: db-prod tiene 16 núcleos (32 hilos)"), "Salida: " + ejecutar(["db-prod", "16"]).strip()`;
