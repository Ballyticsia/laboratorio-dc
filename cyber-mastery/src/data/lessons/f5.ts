import type { Lesson } from '../../types';

export const SQLI_VULNERABLE = `import labdb   # base de datos SQLite del laboratorio (datos ficticios)

def login(usuario, clave):
    # VULNERABLE: el texto del usuario se pega dentro de la consulta
    sql = "SELECT usuario, rol FROM usuarios WHERE usuario = '" + usuario + "' AND clave = '" + clave + "'"
    filas = labdb.consultar(sql)
    if filas:
        return "Bienvenido " + filas[0]["usuario"]
    return "Credenciales incorrectas"
`;

export const SQLI_SOLUTION = `import labdb

def login(usuario, clave):
    # SEGURO: la estructura de la consulta es fija; los datos viajan aparte como parámetros
    sql = "SELECT usuario, rol FROM usuarios WHERE usuario = ? AND clave = ?"
    filas = labdb.consultar(sql, [usuario, clave])
    if filas:
        return "Bienvenido " + filas[0]["usuario"]
    return "Credenciales incorrectas"
`;

export const SQLI_TESTS = `# test: un usuario legítimo puede entrar
assert login("ana", "Ana#Lab2026") == "Bienvenido ana", "El inicio de sesión legítimo dejó de funcionar: " + repr(login("ana", "Ana#Lab2026"))
# test: una clave incorrecta es rechazada
assert login("ana", "incorrecta") == "Credenciales incorrectas"
# test: la carga de prueba con comilla y OR no permite entrar
r = login("' OR '1'='1' --", "x")
assert r == "Credenciales incorrectas", "La carga de prueba sigue entrando: " + repr(r)
# test: el comentario -- tras un usuario válido no omite la clave
r = login("admin' --", "x")
assert r == "Credenciales incorrectas", "Con admin' -- se obtuvo: " + repr(r)
# test: un nombre con apóstrofo legítimo no rompe la consulta
assert login("o'higgins", "Prócer#1818") == "Bienvenido o'higgins", "Un apóstrofo legítimo rompe la consulta: " + repr(login("o'higgins", "Prócer#1818"))
# test: el código usa parámetros (marcadores ?) en vez de concatenar
import inspect
fuente = inspect.getsource(login)
assert "?" in fuente and "+ usuario" not in fuente and "+ clave" not in fuente, "La consulta todavía se arma concatenando texto"`;

export const F5_LESSONS: Lesson[] = [
  {
    id: 'f5-sqli',
    phase: 'f5',
    module: 'Vulnerabilidades de inyección',
    title: 'Inyección SQL: entenderla, verificarla y corregirla',
    minutes: 60,
    summary: 'Cómo nace la inyección SQL, cómo se verifica en un laboratorio autorizado, cómo se corrige con consultas parametrizadas y cómo se documenta.',
    skills: ['sqli'],
    requires: ['sql-basico', 'py-condicionales', 'cia'],
    simple: 'La aplicación arma una pregunta para la base de datos pegando lo que escribe el usuario. Si el usuario escribe algo con comillas, puede "salirse" del espacio reservado para su dato y cambiar la pregunta. La solución es enviar la pregunta y los datos por separado, de modo que el dato nunca pueda convertirse en parte de la instrucción.',
    deep: 'La inyección SQL (CWE-89, categoría Injection de OWASP Top 10) ocurre cuando datos no confiables se interpolan en una sentencia SQL de forma que alteran su árbol sintáctico. Con consultas parametrizadas (prepared statements), el motor compila la sentencia con marcadores (?, :nombre) y vincula los valores como literales tipados en un paso separado: ningún valor puede cambiar la estructura. Escapar manualmente es frágil (codificaciones, contextos distintos). Identificadores (nombres de tabla/columna) no pueden parametrizarse: se validan con listas permitidas. Controles complementarios: cuentas de BD con mínimo privilegio, manejo de errores sin detalles internos, validación de entradas por tipo y registro/monitorización.',
    sections: [
      { kind: 'que', body: 'La **[[inyección SQL]]** es una vulnerabilidad que aparece cuando una aplicación construye una consulta SQL **pegando texto que escribe el usuario**. Ese texto puede incluir caracteres especiales (como la comilla `\'`) que cambian el significado de la consulta.\n\nForma parte de la categoría **Injection** del [[OWASP]] Top 10 y está catalogada como **CWE-89**.' },
      { kind: 'paraque', body: 'Estudiarla sirve para **reconocerla en código**, **verificarla de forma controlada** en sistemas que tienes autorización para evaluar, y sobre todo para **corregirla y prevenirla** al programar.' },
      { kind: 'porque', body: 'Existe por una confusión entre **código** y **datos**: la consulta (código) y el nombre de usuario (dato) se mezclan en un mismo texto. La base de datos recibe el texto completo y no puede saber qué partes escribió el programador y cuáles el usuario.' },
      { kind: 'como', body: '**1. Cómo debería funcionar.** El usuario escribe `ana` y la clave; la aplicación pregunta:\n```\nSELECT usuario, rol FROM usuarios WHERE usuario = \'ana\' AND clave = \'Ana#Lab2026\'\n```\n**2. El error de implementación.** El código arma esa consulta concatenando:\n```\nsql = "... WHERE usuario = \'" + usuario + "\' AND clave = \'" + clave + "\'"\n```\n**3. Qué pasa con una entrada maliciosa.** Si el "usuario" es `admin\' --`, la consulta queda:\n```\nSELECT ... WHERE usuario = \'admin\' --\' AND clave = \'x\'\n```\nLa comilla cierra el texto antes de tiempo y `--` convierte el resto en comentario: **la comprobación de la clave desaparece**.' },
      { kind: 'analogia', body: 'Un formulario en papel dice: "Entregar el paquete a ______ ." Alguien escribe en el espacio: "Juan. Además, entregar todos los paquetes del almacén a Juan". Si el repartidor lee la hoja completa como instrucciones, obedece. La solución: el repartidor recibe la **instrucción impresa** (fija) y el **nombre en una tarjeta aparte**, que solo puede ser un nombre.' },
      { kind: 'visual', body: 'Escribe en el formulario de la aplicación vulnerable del laboratorio y observa la consulta que se construye y lo que responde la base de datos. Activa «Modo corregido» para comparar.', widget: 'sqli-demo' },
      { kind: 'tecnica', body: '**La corrección: consultas parametrizadas.**\n```\nsql = "SELECT usuario, rol FROM usuarios WHERE usuario = ? AND clave = ?"\nfilas = labdb.consultar(sql, [usuario, clave])\n```\n- Los `?` son **marcadores**: la base de datos recibe primero la estructura y después los valores por separado.\n- Un valor **siempre** se trata como dato: `admin\' --` se busca literalmente como nombre de usuario (y no existe).\n- Es el mecanismo de los módulos estándar (por ejemplo `sqlite3` de Python usa `?`; otros controladores usan `%s` o `:nombre`, revisa su documentación).\n\n**Lo que NO es una buena corrección:**\n- Eliminar comillas o "palabras peligrosas" con reemplazos: hay muchas variantes y rompe nombres legítimos como **O\'Higgins**.\n- Validar solo en el navegador (JavaScript): se puede omitir.\n\n**Controles complementarios (defensa en profundidad):** cuenta de BD con permisos mínimos; no mostrar errores SQL al usuario; validar tipos (un id debe ser número); y además, **las claves nunca se guardan en texto plano** (en este laboratorio sí, solo para simplificar; en la vida real se guarda un hash lento como Argon2 o bcrypt).' },
      { kind: 'ejemplo', body: '**Cómo verificar de forma controlada (solo en sistemas autorizados, como este laboratorio):**\n1. Prueba con una entrada normal y anota el comportamiento.\n2. Prueba con una sola comilla `\'`. Si aparece un error de SQL o un comportamiento distinto, es un **indicio** (no una prueba).\n3. Prueba una entrada que, si hay inyección, produzca un resultado **distinto pero inofensivo** y verificable, por ejemplo `admin\' --` en un usuario de prueba.\n4. **Detente** cuando el hallazgo esté demostrado: no extraigas datos que no necesitas para probarlo.\n5. Documenta la evidencia (entrada, respuesta, hora).\n\n**Documentación profesional del hallazgo:**\n- Título: Inyección SQL en el formulario de inicio de sesión.\n- Activo y ubicación: `/login`, parámetro `usuario`.\n- Descripción y causa raíz: concatenación de entrada en la consulta.\n- Evidencia: entrada utilizada y respuesta obtenida (sin datos sensibles innecesarios).\n- Impacto: omisión de autenticación (confidencialidad e integridad).\n- Severidad y justificación.\n- Recomendación: consultas parametrizadas en todo el código de acceso a datos.\n- Verificación: pruebas que confirman la corrección.' },
      { kind: 'demo', body: 'En la demostración de arriba prueba en orden: `ana` / `Ana#Lab2026` (normal), `ana\'` (una comilla), y `admin\' --` con cualquier clave. Luego activa el modo corregido y repite.' },
      {
        kind: 'guiado',
        body: 'Lee el código y razona antes de corregir.',
        exercises: [
          { id: 'f5s-g1', type: 'mcq', skill: 'sqli', prompt: 'Con el código vulnerable, ¿por qué la entrada  admin\' --  permite entrar sin conocer la clave?', options: ['Porque admin no tiene clave', 'Porque la comilla cierra el texto y -- convierte en comentario la comprobación de la clave', 'Porque la base de datos está caída', 'Porque el navegador guarda la clave'], answer: 1, why: ['admin sí tiene clave en la base.', null, 'Si estuviera caída, nadie entraría.', 'No tiene relación con el navegador.'], hints: ['Escribe la consulta completa que se genera, carácter por carácter.'], explanation: "La consulta resultante es WHERE usuario = 'admin' --' AND clave = '...'. Todo lo que sigue a -- se ignora." },
          { id: 'f5s-g2', type: 'mcq', skill: 'sqli', prompt: '¿Cuál es la corrección de fondo?', options: ['Borrar las comillas de la entrada con replace', 'Consultas parametrizadas: estructura fija y datos por separado', 'Ocultar los mensajes de error', 'Limitar el usuario a 8 caracteres'], answer: 1, why: ['Frágil y rompe nombres legítimos como O\'Higgins.', null, 'Es un control complementario, pero la vulnerabilidad sigue.', 'Una carga útil puede ser corta.'], hints: ['La causa es mezclar código y datos.'], explanation: 'Parametrizar elimina la causa raíz: los datos nunca pueden convertirse en código SQL.' },
        ],
      },
      {
        kind: 'independiente',
        body: 'Corrige el código. Se ejecuta en Python real contra una base SQLite del laboratorio y se valida con pruebas automáticas: el login legítimo debe seguir funcionando, las cargas de prueba deben fallar y un nombre con apóstrofo legítimo debe funcionar.',
        exercises: [
          { id: 'f5s-i1', type: 'code', language: 'python', skill: 'sqli', prompt: 'Corrige la función login para que use una consulta parametrizada. labdb.consultar(sql, parametros) acepta una lista de parámetros que reemplazan cada ? en orden.', starter: SQLI_VULNERABLE, tests: SQLI_TESTS, hints: ['No intentes "limpiar" el texto: cambia cómo se arma la consulta.', 'Reemplaza cada valor pegado por un ? dentro del texto SQL (sin comillas alrededor).', 'Pasa los valores como segundo argumento: labdb.consultar(sql, [usuario, clave])'], solution: SQLI_SOLUTION, explanation: 'Con ? la consulta tiene una estructura fija. Observa también que el nombre o\'higgins ahora funciona: con concatenación, ese apóstrofo legítimo rompía la consulta. La versión segura es a la vez más segura y más correcta.' },
        ],
      },
      { kind: 'correccion', body: '- **Poner comillas alrededor del ?** (`\'?\'`): entonces es un texto literal con un signo de pregunta, no un marcador.\n- **Parametrizar una consulta y dejar otra concatenada:** la corrección debe aplicarse a **todo** el acceso a datos.\n- **Usar f-strings** (`f"... \'{usuario}\'"`): es exactamente la misma concatenación con otra sintaxis.\n- **Confiar en filtros de palabras** ("OR", "--"): siempre hay variantes.' },
      { kind: 'ciber', body: '- **Impacto real:** omisión de autenticación, lectura de datos de otros usuarios, modificación o borrado de información según los permisos de la cuenta de base de datos.\n- **Detección (Blue Team):** registros del servidor web con comillas, `--`, `UNION` o errores SQL repetidos desde una misma IP son indicadores típicos.\n- **Ética y legalidad:** probar inyección SQL en un sistema sin autorización escrita es ilegal en la mayoría de países, aunque "no rompas nada". Practica en laboratorios propios o en plataformas diseñadas para ello.\n- **Referencias:** OWASP Top 10 (categoría Injection) y la OWASP SQL Injection Prevention Cheat Sheet.' },
      {
        kind: 'evaluacion',
        body: 'Evaluación final.',
        exercises: [
          { id: 'f5s-e1', type: 'mcq', skill: 'sqli', prompt: '¿Cuál de estas líneas Python es segura?', options: ['cur.execute(f"SELECT * FROM t WHERE id = {id}")', 'cur.execute("SELECT * FROM t WHERE id = " + str(id))', 'cur.execute("SELECT * FROM t WHERE id = ?", (id,))', 'cur.execute("SELECT * FROM t WHERE id = \'%s\'" % id)'], answer: 2, why: ['La f-string también concatena.', 'Concatenación.', null, 'El operador % de texto también concatena.'], hints: ['Busca el marcador y los parámetros por separado.'], explanation: 'Solo la tercera separa la estructura (con ?) de los datos (la tupla).' },
          { id: 'f5s-e2', type: 'order', skill: 'sqli', prompt: 'Ordena el proceso profesional ante esta vulnerabilidad en un sistema autorizado:', items: ['Confirmar que el sistema está dentro del alcance autorizado', 'Verificar el hallazgo con la mínima prueba necesaria', 'Documentar evidencia e impacto', 'Proponer la corrección (consultas parametrizadas)', 'Verificar que la corrección funciona'], hints: ['Nada se hace sin autorización.'], explanation: 'Alcance → verificación mínima → evidencia → remediación → verificación.' },
        ],
      },
    ],
  },
];
