// Explicaciones pedagógicas de cada comando simulado (no son copias de las páginas man reales).
// Comportamiento de referencia: GNU coreutils / Bash en Linux. Referencia oficial: https://www.gnu.org/software/coreutils/manual/

export interface CommandDoc {
  name: string;
  summary: string;
  meaning: string;
  usage: string;
  options?: Record<string, string>;
  examples: string[];
  security?: string;
}

export const COMMAND_DOCS: Record<string, CommandDoc> = {
  pwd: { name: 'pwd', summary: 'Muestra en qué carpeta estás.', meaning: '"print working directory": imprime el directorio de trabajo actual.', usage: 'pwd', examples: ['pwd'], security: 'En una investigación, saber dónde estás evita ejecutar comandos sobre la carpeta equivocada.' },
  ls: { name: 'ls', summary: 'Lista el contenido de una carpeta.', meaning: '"list".', usage: 'ls [opciones] [ruta]', options: { '-l': 'formato largo: permisos, propietario, tamaño', '-a': 'incluye archivos ocultos (los que empiezan con .)', '-la': 'combina -l y -a' }, examples: ['ls', 'ls -la', 'ls /etc'], security: 'ls -la revela archivos ocultos y permisos: lo primero que revisa un analista al auditar una carpeta.' },
  cd: { name: 'cd', summary: 'Cambia de carpeta.', meaning: '"change directory".', usage: 'cd [ruta]', options: { '..': 'sube a la carpeta padre', '~': 'vuelve a tu carpeta personal', '/': 'va a la raíz' }, examples: ['cd documentos', 'cd ..', 'cd /var/log', 'cd ~'] },
  mkdir: { name: 'mkdir', summary: 'Crea carpetas.', meaning: '"make directory".', usage: 'mkdir [-p] carpeta', options: { '-p': 'crea también las carpetas intermedias que falten, sin error si ya existen' }, examples: ['mkdir informes', 'mkdir -p a/b/c'] },
  touch: { name: 'touch', summary: 'Crea un archivo vacío (o actualiza su fecha).', meaning: '"tocar" el archivo: si no existe, lo crea.', usage: 'touch archivo', examples: ['touch notas.txt'] },
  cat: { name: 'cat', summary: 'Muestra el contenido de archivos.', meaning: '"concatenate": une y muestra archivos.', usage: 'cat archivo...', examples: ['cat bienvenida.txt', 'cat /etc/hostname'], security: 'Leer /var/log/auth.log con cat es el primer paso para revisar intentos de inicio de sesión.' },
  echo: { name: 'echo', summary: 'Imprime texto.', meaning: 'Repite ("hace eco de") lo que le das.', usage: 'echo texto', examples: ['echo hola', 'echo hola > saludo.txt', 'echo otra >> saludo.txt', 'echo $HOME'] },
  cp: { name: 'cp', summary: 'Copia archivos.', meaning: '"copy".', usage: 'cp [-r] origen destino', options: { '-r': 'copia carpetas completas (recursivo)' }, examples: ['cp notas.txt copia.txt', 'cp -r documentos respaldo'] },
  mv: { name: 'mv', summary: 'Mueve o renombra.', meaning: '"move".', usage: 'mv origen destino', examples: ['mv viejo.txt nuevo.txt', 'mv nota.txt documentos/'] },
  rm: { name: 'rm', summary: 'Elimina archivos (sin papelera).', meaning: '"remove".', usage: 'rm [-r] [-f] ruta', options: { '-r': 'borra carpetas y su contenido', '-f': 'no pregunta ni avisa si no existe' }, examples: ['rm basura.txt', 'rm -r carpeta_vieja'], security: 'En Linux real, rm no tiene papelera. Revisa siempre la ruta antes de borrar.' },
  rmdir: { name: 'rmdir', summary: 'Elimina carpetas vacías.', meaning: '"remove directory".', usage: 'rmdir carpeta', examples: ['rmdir vacia'] },
  grep: { name: 'grep', summary: 'Busca líneas que contienen un texto.', meaning: '"global regular expression print".', usage: 'grep [opciones] patrón [archivo]', options: { '-i': 'ignora mayúsculas/minúsculas', '-n': 'muestra número de línea', '-v': 'muestra las líneas que NO coinciden', '-c': 'cuenta coincidencias', '-r': 'busca en carpetas' }, examples: ['grep manzana documentos/lista.txt', 'grep -i failed /var/log/auth.log', 'cat lista.txt | grep pera'], security: 'grep es la herramienta básica del analista: filtrar "Failed password" en un registro revela intentos de fuerza bruta.' },
  find: { name: 'find', summary: 'Busca archivos por nombre o tipo.', meaning: '"encontrar".', usage: 'find [ruta] -name patrón [-type f|d]', options: { '-name': 'patrón de nombre (* = cualquier texto)', '-type f': 'solo archivos', '-type d': 'solo carpetas' }, examples: ['find . -name "*.txt"', 'find /home -type d'] },
  chmod: { name: 'chmod', summary: 'Cambia permisos.', meaning: '"change mode".', usage: 'chmod modo archivo', options: { '755': 'rwx para el dueño, r-x para grupo y otros', '644': 'rw- para el dueño, r-- para el resto', 'u+x': 'agrega ejecución al dueño (u=usuario, g=grupo, o=otros)' }, examples: ['chmod 600 secreto.txt', 'chmod u+x script.sh'], security: 'Permisos demasiado abiertos (777) son una mala configuración clásica. Principio de mínimo privilegio: da solo lo necesario.' },
  whoami: { name: 'whoami', summary: 'Muestra tu usuario.', meaning: '"who am I?".', usage: 'whoami', examples: ['whoami'] },
  id: { name: 'id', summary: 'Muestra tu usuario, identificador y grupos.', meaning: '"identity".', usage: 'id', examples: ['id'] },
  ps: { name: 'ps', summary: 'Lista procesos (programas en ejecución).', meaning: '"process status".', usage: 'ps [aux]', options: { aux: 'todos los procesos de todos los usuarios' }, examples: ['ps', 'ps aux'], security: 'Un proceso desconocido o con nombre engañoso puede indicar compromiso.' },
  head: { name: 'head', summary: 'Muestra las primeras líneas.', meaning: '"cabeza".', usage: 'head [-n N] archivo', examples: ['head -n 2 lista.txt'] },
  tail: { name: 'tail', summary: 'Muestra las últimas líneas.', meaning: '"cola".', usage: 'tail [-n N] archivo', examples: ['tail -n 3 /var/log/auth.log'], security: 'Los eventos más recientes de un registro están al final: tail es la forma rápida de verlos.' },
  wc: { name: 'wc', summary: 'Cuenta líneas, palabras y caracteres.', meaning: '"word count".', usage: 'wc [-l] archivo', examples: ['wc -l lista.txt', 'grep Failed /var/log/auth.log | wc -l'] },
  sort: { name: 'sort', summary: 'Ordena líneas.', meaning: '"ordenar".', usage: 'sort archivo', examples: ['sort lista.txt'] },
  uniq: { name: 'uniq', summary: 'Elimina líneas repetidas consecutivas.', meaning: '"único".', usage: 'uniq [-c]', options: { '-c': 'antepone cuántas veces aparece' }, examples: ['sort lista.txt | uniq -c'] },
  env: { name: 'env', summary: 'Muestra las variables de entorno.', meaning: '"environment".', usage: 'env', examples: ['env', 'export COLOR=verde', 'echo $COLOR'] },
  export: { name: 'export', summary: 'Define una variable de entorno.', meaning: '"exportar" la variable a los programas que inicies.', usage: 'export NOMBRE=valor', examples: ['export EDITOR=nano'] },
  history: { name: 'history', summary: 'Muestra los comandos que escribiste.', meaning: '"historial".', usage: 'history', examples: ['history'] },
  clear: { name: 'clear', summary: 'Limpia la pantalla.', meaning: '"limpiar".', usage: 'clear', examples: ['clear'] },
  help: { name: 'help', summary: 'Lista los comandos disponibles en este simulador.', meaning: '"ayuda".', usage: 'help', examples: ['help'] },
  man: { name: 'man', summary: 'Muestra la explicación de un comando.', meaning: '"manual". En Linux real abre el manual oficial; aquí muestra una versión pedagógica.', usage: 'man comando', examples: ['man ls'] },
  sudo: { name: 'sudo', summary: 'Ejecuta un comando como otro usuario (normalmente root).', meaning: '"superuser do".', usage: 'sudo comando', examples: ['sudo apt update'], security: 'En este simulador sudo está deshabilitado a propósito: practicamos sin privilegios administrativos (mínimo privilegio).' },
  uname: { name: 'uname', summary: 'Muestra información del sistema.', meaning: '"unix name".', usage: 'uname [-a]', examples: ['uname -a'] },
  hostname: { name: 'hostname', summary: 'Muestra el nombre del equipo.', meaning: '"nombre del host".', usage: 'hostname', examples: ['hostname'] },
  date: { name: 'date', summary: 'Muestra la fecha y hora.', meaning: '"fecha".', usage: 'date', examples: ['date'] },
  tree: { name: 'tree', summary: 'Dibuja el árbol de carpetas.', meaning: '"árbol". (En muchas distribuciones hay que instalarlo aparte.)', usage: 'tree [ruta]', examples: ['tree', 'tree documentos'] },
  explain: { name: 'explain', summary: 'Descompone un comando y explica cada parte (exclusivo del simulador).', meaning: 'Herramienta pedagógica.', usage: 'explain comando completo', examples: ['explain ls -la /etc', 'explain grep -i failed /var/log/auth.log'] },
};
