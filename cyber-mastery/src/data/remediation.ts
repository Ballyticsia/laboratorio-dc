// Banco de ejercicios de refuerzo: se proponen cuando el motor adaptativo detecta errores repetidos
// en un concepto, antes de permitir avanzar a contenidos que dependen de él.

import type { Exercise } from '../types';

export const REMEDIATION: Exercise[] = [
  // Hardware
  { id: 'r-hw-1', type: 'mcq', skill: 'hw', prompt: 'Piensa en la cocina: ¿qué componente es la "mesa de trabajo" que se limpia al cerrar?', options: ['Disco', 'RAM', 'CPU'], answer: 1, why: ['El disco es la despensa: conserva todo.', null, 'La CPU es el cocinero.'], hints: ['Se borra al apagar.'], explanation: 'La RAM es la memoria de trabajo, volátil.' },
  { id: 'r-hw-2', type: 'mcq', skill: 'hw', prompt: 'Guardas un archivo y apagas el computador. Al encenderlo, ¿de dónde se lee el archivo?', options: ['RAM', 'Almacenamiento (SSD/HDD)', 'CPU'], answer: 1, why: ['La RAM se vació al apagar.', null, 'La CPU no guarda archivos.'], hints: ['¿Qué sobrevive sin electricidad?'], explanation: 'El almacenamiento es no volátil.' },
  // Binario
  { id: 'r-bin-1', type: 'text', skill: 'binario', prompt: 'Paso a paso: 00000011 en decimal. (posiciones que valen 2 y 1)', accept: ['3'], hints: ['2 + 1'], explanation: '2 + 1 = 3.' },
  { id: 'r-bin-2', type: 'text', skill: 'binario', prompt: '00010000 en decimal (el 1 está en la quinta posición desde la derecha).', accept: ['16'], hints: ['1, 2, 4, 8, 16…'], explanation: 'La quinta posición vale 16.' },
  { id: 'r-bin-3', type: 'text', skill: 'binario', prompt: '¿Cuánto vale la letra A del hexadecimal en decimal?', accept: ['10'], hints: ['0-9 y luego A, B, C…'], explanation: 'A = 10, B = 11, … F = 15.' },
  // Archivos
  { id: 'r-arc-1', type: 'mcq', skill: 'archivos', prompt: '¿Con qué carácter empieza SIEMPRE una ruta absoluta en Linux?', options: ['.', '/', '~', '\\'], answer: 1, why: ['El punto indica la carpeta actual (relativa).', null, '~ es un atajo que la shell expande, pero la ruta resultante empieza con /.', 'Es el separador de Windows.'], hints: ['La raíz.'], explanation: 'Las rutas absolutas parten de la raíz /.' },
  { id: 'r-arc-2', type: 'text', skill: 'archivos', prompt: 'Estás en /etc. ¿Qué ruta absoluta es  ../var  ?', accept: ['/var', '/var/'], hints: ['.. desde /etc es /'], explanation: 'Subes a / y entras a var.' },
  // Terminal
  { id: 'r-ter-1', type: 'mcq', skill: 'terminal', prompt: 'En  grep -i error app.log , ¿qué es -i?', options: ['Comando', 'Opción', 'Argumento'], answer: 1, why: ['El comando es grep.', null, 'Los argumentos son error y app.log.'], hints: ['Empieza con guion.'], explanation: '-i es una opción (ignorar mayúsculas).' },
  { id: 'r-ter-2', type: 'mcq', skill: 'terminal', prompt: 'El error dice "No existe el archivo o el directorio". ¿Qué revisas primero?', options: ['Reinstalar Linux', 'Con pwd y ls: si estás en la carpeta correcta y el nombre está bien escrito', 'Ejecutar como root'], answer: 1, why: ['Totalmente desproporcionado.', null, 'No es un problema de permisos.'], hints: ['Lee el error: dice que no EXISTE.'], explanation: 'Casi siempre es una ruta o un nombre mal escrito.' },
  // Navegación
  { id: 'r-nav-1', type: 'text', skill: 'navegacion', prompt: 'Comando para volver a tu carpeta personal desde cualquier lugar (2 caracteres o más).', accept: ['cd', 'cd ~', 'cd $home'], hints: ['cd sin argumentos o con ~'], explanation: 'cd o cd ~.' },
  { id: 'r-nav-2', type: 'mcq', skill: 'navegacion', prompt: '¿Qué operador AGREGA al final de un archivo sin borrarlo?', options: ['>', '>>', '|'], answer: 1, why: ['> reemplaza.', null, '| conecta comandos.'], hints: ['Dos signos.'], explanation: '>> agrega.' },
  // Permisos
  { id: 'r-per-1', type: 'text', skill: 'permisos', prompt: '¿Cuánto vale r-- en octal?', accept: ['4'], hints: ['r=4, w=2, x=1'], explanation: 'Solo r: 4.' },
  { id: 'r-per-2', type: 'text', skill: 'permisos', prompt: '¿Cuánto vale rw- en octal?', accept: ['6'], hints: ['4 + 2'], explanation: '4 + 2 = 6.' },
  { id: 'r-per-3', type: 'text', skill: 'permisos', prompt: 'Escribe en octal: rwx------', accept: ['700'], hints: ['rwx=7; --- = 0'], explanation: '7, 0, 0 → 700.' },
  // Python variables
  { id: 'r-pyv-1', type: 'mcq', skill: 'py-variables', prompt: 'x = input("Edad: ") y el usuario escribe 30. ¿Qué tipo tiene x?', options: ['int', 'str', 'float'], answer: 1, why: ['input nunca convierte por su cuenta.', null, 'No.'], hints: ['input siempre devuelve…'], explanation: 'input() devuelve str. Hay que convertir con int().' },
  { id: 'r-pyv-2', type: 'code', language: 'python', skill: 'py-variables', prompt: 'Crea la variable total con la suma de los enteros 15 y 27, y muéstrala.', starter: '', tests: '# test: total vale 42\nassert total == 42\n# test: se muestra 42\nassert salida.strip() == "42"', hints: ['total = 15 + 27', 'print(total)'], solution: 'total = 15 + 27\nprint(total)', explanation: 'Asignar y mostrar.' },
  // Condicionales
  { id: 'r-pyc-1', type: 'mcq', skill: 'py-condicionales', prompt: '¿Qué operador COMPARA si dos valores son iguales?', options: ['=', '==', '==='], answer: 1, why: ['= asigna.', null, '=== no existe en Python (sí en JavaScript).'], hints: ['Uno asigna, otro compara.'], explanation: '== compara; = asigna.' },
  { id: 'r-pyc-2', type: 'code', language: 'python', skill: 'py-condicionales', prompt: 'Lee un número. Si es mayor que 100 muestra "GRANDE"; si no, "PEQUEÑO".', stdin: ['150'], starter: 'n = int(input())\n', tests: '# test: 150 es GRANDE\nassert ejecutar(["150"]).strip() == "GRANDE"\n# test: 100 es PEQUEÑO (límite)\nassert ejecutar(["100"]).strip() == "PEQUEÑO", "Revisa el límite: 100 NO es mayor que 100"\n# test: 3 es PEQUEÑO\nassert ejecutar(["3"]).strip() == "PEQUEÑO"', hints: ['if n > 100:', 'No olvides los : y la sangría de 4 espacios.'], solution: 'n = int(input())\nif n > 100:\n    print("GRANDE")\nelse:\n    print("PEQUEÑO")', explanation: 'Un if/else con > (estrictamente mayor). 100 no es mayor que 100.' },
  { id: 'r-pyc-3', type: 'mcq', skill: 'py-condicionales', prompt: 'Con x = 7: ¿qué se muestra?\n\nif x > 5:\n    print("A")\nelif x > 3:\n    print("B")', options: ['A', 'B', 'A y B'], answer: 0, why: [null, 'La primera condición ya se cumplió.', 'Solo se ejecuta el primer bloque verdadero.'], hints: ['elif solo se evalúa si lo anterior fue falso.'], explanation: 'Solo el primer bloque verdadero se ejecuta.' },
  // SQL
  { id: 'r-sql-1', type: 'mcq', skill: 'sql-basico', prompt: '¿Qué parte de una consulta FILTRA las filas?', options: ['SELECT', 'FROM', 'WHERE'], answer: 2, why: ['SELECT elige columnas.', 'FROM elige la tabla.', null], hints: ['"donde".'], explanation: 'WHERE filtra filas.' },
  // Redes
  { id: 'r-red-1', type: 'mcq', skill: 'red-basica', prompt: 'Dentro de la misma red local, los equipos se conectan a través de un…', options: ['Router', 'Switch', 'Servidor DNS'], answer: 1, why: ['El router conecta redes distintas.', null, 'El DNS traduce nombres.'], hints: ['Misma red.'], explanation: 'El switch conecta equipos de la misma LAN.' },
  { id: 'r-ip-1', type: 'mcq', skill: 'ip', prompt: 'Con /24, ¿cuántos números de la IP indican la red?', options: ['1', '2', '3', '4'], answer: 2, why: ['Eso sería /8.', 'Eso sería /16.', null, 'Eso sería /32.'], hints: ['24 bits ÷ 8 bits por número.'], explanation: '24 / 8 = 3 números.' },
  { id: 'r-ip-2', type: 'text', skill: 'ip', prompt: '¿Cuántos hosts utilizables tiene una red /24?', accept: ['254'], hints: ['256 − 2'], explanation: '256 direcciones − red − broadcast = 254.' },
  // CIA
  { id: 'r-cia-1', type: 'mcq', skill: 'cia', prompt: 'Alguien lee sin permiso las fichas médicas de un paciente. ¿Principio afectado?', options: ['Confidencialidad', 'Integridad', 'Disponibilidad'], answer: 0, why: [null, 'No se modificaron.', 'Siguen disponibles.'], hints: ['Acceso no autorizado a información.'], explanation: 'Confidencialidad.' },
];
