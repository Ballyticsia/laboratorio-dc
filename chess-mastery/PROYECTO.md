# Seguimiento del proyecto — Chess Mastery AI

Última actualización: 24-12-2026.

## Terminado y verificado

| Área | Qué hay | Cómo se verificó |
|---|---|---|
| Núcleo de reglas | chess.js para legalidad, FEN, SAN; análisis propio (piezas colgadas, intercambio estático, zona del rey, horquillas, clavadas, enfiladas, descubiertos, jaque doble) | `tests/rules.test.ts` |
| Motor | Stockfish 19 lite (WASM) en un Web Worker; motor JS de respaldo si el WASM no carga | Navegador: Configuración muestra «Stockfish (WebAssembly)»; laboratorio muestra las 3 mejores jugadas |
| Clasificación de jugadas | excelente / buena / razonable / imprecisión / error / error grave por pérdida en centipeones; las jugadas razonables no se marcan como error | `tests/rules.test.ts`, partida guiada en navegador |
| Currículo | 48 lecciones, niveles 0–7, cada una con los 9 pasos (intuitiva, técnica, demostración, ejemplo, guiado, independiente, corrección razonada, transferencia, evaluación) | `tests/curriculum.test.ts` (estructura, legalidad de todas las jugadas) |
| Calidad de los ejercicios | 160 ejercicios de jugada revisados con Stockfish; posiciones legales y con el material igualado antes de la táctica (que no se gane «porque sí»). Las 18 lecciones nuevas se revisaron además con Stockfish 16 completo: solución, línea del rival, demostraciones y alternativas casi iguales | `npm run validate:engine` → «Sin problemas»; `scripts/lessons/check_lessons.py` (ver `scripts/lessons/README.md`); test de posiciones legales |
| Progreso | dominio por concepto, repaso espaciado (SM-2), historial de errores convertido en ejercicios, XP, logros, meta diaria; exportar/importar | `tests/progress.test.ts` |
| Páginas | Inicio, Academia, Profesor, Pensar, Tácticas, Estrategia, Medio juego, Finales, Mate, Visualización, Laboratorio, Aperturas, Jugar (guiado, semiguiado o independiente; blancas o negras; dificultad ajustable), Mis partidas, Errores, Problemas, Contrarreloj, Desafíos y exámenes, Diagnóstico, Configuración | `tests/ui.test.tsx`; Playwright en 1366 px y iPhone 13: sin errores ni desbordes |
| Aperturas | Italiana, Española, Escocesa, Londres, Gambito de dama (blancas); Siciliana, Francesa, Caro-Kann (negras): ideas por jugada, plan de peones, trampas, práctica con desvíos juzgados por el motor | `tests/content.test.ts` (líneas legales); navegador |
| Profesor IA | servidor propio con la clave fuera del cliente; las jugadas que cita la IA se validan contra jugadas legales, líneas del motor y la partida | `tests/server.test.ts` (saneado, /api/health) |
| Profesor offline | explicaciones, 5 pistas progresivas, plan sugerido, conceptos detectados | pruebas de interfaz y uso en navegador |
| Vega, asistente de voz | Habla durante las partidas: saluda, comenta tus jugadas y las del rival, avisa de amenazas y del final; responde preguntas (con Claude dentro de claude.ai, sin clave; si no, servidor propio o modo offline); entiende jugadas dictadas («caballo a f3», «enroque corto»), «silencio», «repite»; micrófono con botón o barra espaciadora; ajustes de voz, velocidad y cuánto habla | `tests/voice.test.ts` (dictado, lectura, saneado de jugadas, comentarios); `tests/ui.test.tsx` (jugada dictada en una partida); visor de claude.ai: saludo, comentarios y permiso para usar Claude |
| Accesibilidad | tema claro/oscuro, paleta para daltonismo, coordenadas, notación en español o inglés, tamaño de texto (normal, grande, muy grande) | navegador |
| Celular | Partida en pantalla completa: tablero ancho, barras de jugador con piezas capturadas y ventaja de material, barra de evaluación horizontal, botones grandes (Girar, Deshacer, Abandonar con doble toque, Nueva), jugadas en una tira deslizable, Vega compacta (solo su último mensaje), rutina plegable. Al arrastrar con el dedo la pieza se dibuja por encima del dedo y se marca la casilla de destino. Confirmación opcional antes de jugar. Barra inferior con Inicio, Aprender, Entrenar, Jugar y Partidas | Visor de claude.ai a 390×844: ninguna de las 19 pantallas se desborda; partida jugada con toques (jugada, confirmación, respuesta del rival y comentario de Vega). `tests/ui.test.tsx` |
| Relojes | 3+2, 5+3, 10+5, 15+10, 30 min o sin reloj; incremento por jugada, aviso de poco tiempo, derrota por tiempo; se pausa al cambiar de app | `tests/mobile.test.ts` (formato y lectura); visor: tiempos e incrementos correctos |
| Partida a medias | La partida en curso se guarda en cada jugada y al cerrar o recargar (con el tiempo que lleva pensando el bando que mueve). Inicio y Jugar ofrecen «Continuar»; una jugada guardada imposible no rompe la pantalla, se recupera la parte válida | Visor: recargar y continuar con los relojes exactos; `tests/ui.test.tsx` |
| Práctica rápida | Sesiones de 3, 5 o 10 minutos: primero tus errores de partida con repaso pendiente, luego conceptos que tocan o que fallas, luego ejercicios de tus lecciones (sin desafíos largos ni repetidos); resumen y XP al final | `tests/mobile.test.ts`, `tests/ui.test.tsx`; visor |
| Contrarreloj | Problemas uno tras otro, de menos a más difíciles (tandas de tres por nivel, del 0 al 7), en 3 minutos, 5 minutos o sin reloj; con tres errores termina. Sin pistas y un solo intento. Récord por modalidad y últimas sesiones, sincronizados. Los fallados pasan al historial de errores. Usa los 199 problemas de tablero de las lecciones | `tests/rush.test.ts`; visor: tres fallos terminan la sesión y queda guardada |
| Puntuación estimada | Al estilo Elo, empieza en 800 y se calcula con tus partidas «contra la computadora» (sin ayuda, desde la posición inicial) frente a la fuerza aproximada de cada nivel. Gráfica partida a partida en Mis partidas, cambio tras cada partida y cifra en el inicio. Es propia de la app: no es un Elo FIDE | `tests/rating.test.ts`; visor con partidas de ejemplo |
| Diseño más didáctico | Cada módulo tiene color e icono propios (Academia, camino de niveles con anillos de progreso, páginas de módulo, problemas). Lección: «La idea» destacada, pasos agrupados en Entender, Practicar y Comprobar con un icono por paso, un profesor dibujado que explica en globos, vocabulario y leyenda de lo que significan las marcas del tablero. Ejercicios: ✓ o ✕ sobre la casilla jugada y aviso grande con la experiencia ganada (la misma que se suma). Revisión: icono de la categoría sobre la casilla, flecha verde con la mejor jugada y tarjeta con «Reintentar». Inicio con accesos grandes y un rival sugerido según tu puntuación | `tests/visual.test.tsx`; visor en claro y oscuro, 390/700/1280 px |
| Problemas por tema | Los 199 problemas de tablero de las lecciones, agrupados por tema (horquilla, clavada, mate en uno…). Puntuación propia de problemas (empieza en 800): cada uno tiene una dificultad según su nivel; se elige el más cercano a tu puntuación y no repite los 30 últimos. Solo cuenta como acierto sin pistas. Muestra los temas que más te cuestan. Sincronizado | `tests/puzzles.test.ts`; visor: un problema fallado baja la puntuación y «Siguiente» carga otro |
| Rivales con personalidad | Cada nivel de la computadora es un personaje inventado con nombre, avatar, historia y estilo (impulsivo, agresivo, sólido, atacante, posicional, táctico, clásico, preciso; el 10 es Stockfish). El estilo solo desempata entre jugadas de valor parecido (nunca más de 1,2 peones peores) y pesa menos en los niveles fuertes. Dicen frases al empezar, al capturar, al dar jaque y al terminar | `tests/personas.test.ts`; visor: Lucía saluda y responde a 1.e4 |
| Nombre de la apertura | Unas 100 líneas en español (abiertas, semiabiertas, cerradas, indias y de flanco), reconocidas por la posición para que valgan las transposiciones. Se ve encima de las jugadas mientras juegas y en el informe, con enlace al repertorio si la apertura está en Aperturas. En Mis partidas, tabla de puntos por apertura | `tests/openings-names.test.ts`; visor con partidas de ejemplo |
| Revisión de partida | Precisión, jugadas por categoría con icono (la mejor, excelente, buena, razonable, imprecisión, error, error grave, golpe que se escapó), gráfica de ventaja que se toca para ir a la jugada, con los errores marcados | Visor: partida analizada de principio a fin |
| Partidas de Carlsen | 2.851 partidas de Magnus Carlsen (2001–2019, colección goatchess con licencia MIT) con sus 261.332 posiciones analizadas por Stockfish 16 (40.000 nodos por posición). Visor jugada a jugada: categoría sobre el tablero, evaluación, mejor jugada del motor con flecha, qué hace la jugada y «Cómo pensarlo»; gráfica de ventaja, precisión de los dos jugadores, momentos clave e ideas de Carlsen en esa partida. Nueve ideas de juego calculadas con sus 1.513 partidas clásicas, ordenadas de la apertura al final: cada una es una ficha con una posición real de sus partidas, su etiqueta (apertura, convertir, finales…) y la cifra; al abrirla, una página propia con la posición en grande, la cifra, la pregunta para hacerse, cómo usarlo, de dónde sale la cifra y varios ejemplos para cambiar de partida, ver la partida o adivinar sus jugadas. Evolución por año, colecciones (mundiales, de niño, remontadas, finales, contra los mejores) y buscador por rival, torneo, año, ritmo, color y resultado. «Adivina sus jugadas»: 3 puntos si coincides, y si no, el motor juzga tu alternativa; récord guardado. Los datos se descargan solo al abrir la sección | `tests/carlsen.test.tsx`: las 2.851 partidas se reproducen con chess.js (todas legales), una evaluación por posición, las mejores jugadas guardadas son legales, las cifras de las ideas se recalculan igual en TypeScript que en Python, cada ejemplo trae una posición legal, la página de cada idea cambia de ejemplo, explicaciones con casos conocidos; visor: inicio, partida y adivinanza en claro, oscuro, 390 y 1280 px |
| Reproductor de partidas | En las partidas de Carlsen y en la revisión de tus partidas: reproducir/pausa, jugada anterior y siguiente, inicio y final, tres velocidades (2,8 s, 1,6 s y 0,7 s por jugada), sonido de cada jugada, barra de avance, pausa automática en los momentos clave (o en tus errores) con el motivo, y narración en voz alta opcional (la jugada en palabras y, al parar, la explicación). Tocar una jugada o la gráfica detiene la reproducción. Espacio y flechas del teclado. La explicación de cada jugada entra con una animación corta. Velocidad y opciones se recuerdan | `tests/playback.test.tsx` (avance, pausa, velocidad guardada, parada en momento clave, parada al navegar, ver otra vez, teclado); visor: partida Duda–Carlsen se detiene sola en 38.Tc1 |
| Sincronización | Dentro de claude.ai el progreso se guarda en tu espacio privado del artefacto (base de datos de claude.ai) y se combina entre celular y computador sin perder nada: lecciones, conceptos, errores, partidas, historial y logros se unen; los ajustes más recientes ganan; reiniciar el progreso se propaga. Nunca escribe antes de leer lo guardado. Se puede desactivar | `tests/sync.test.ts` (combinación, documentos, base de datos simulada: no escribe antes de leer, no repite escrituras, reinicio); visor: «Sincronizado» |
| Copias de seguridad | Descargar copia (dentro de claude.ai con el permiso de descargas), copiar al portapapeles, importar archivo o pegar copia. PGN de cada partida: copiar o descargar | visor; `tests/progress.test.ts` |
| Personalización | Color de acento (6), 8 tableros, tamaño de texto, sonidos sintetizados (jugada, captura, enroque, jaque, coronación, aciertos, poco tiempo), vibración donde el navegador la permite, marcar jugadas posibles, resaltar última jugada, coronar siempre a dama, confirmar jugadas (nunca, en pantallas táctiles, siempre), reloj, color y nivel por defecto | `tests/ui.test.tsx` (tema y reinicio); visor |
| Vega personalizable | Nombre propio y 5 personalidades (cercana, tranquila, entusiasta, exigente, divertida) que cambian sus frases y su estilo con Claude; los hechos siguen saliendo del motor | `tests/mobile.test.ts` |
| Motor dentro de claude.ai | Stockfish 10 (asm.js) cargado desde jsDelivr dentro de un worker, con tiempo máximo por jugada; si no carga, el motor interno | Visor con el archivo servido localmente: carga y juega; sin red: cae al motor interno sin errores visibles |
| Diseño | Identidad de sitio de ajedrez: fondo blanco, cabecera negra con cinco secciones (Inicio, Aprender, Jugar, Entrenar, Mis partidas) y sus páginas en pestañas, tablero de madera y un rojo de torneo como acento (se puede cambiar). Botones en tinta, superficies planas con líneas finas en vez de tarjetas sobre fondo gris. Schibsted Grotesk para títulos e interfaz y Literata para el texto de las lecciones, incluidas en la app. Iconos Lucide. En el celular: menú a pantalla completa y barra inferior. Tema «Automático» que sigue a claude.ai o al dispositivo. Los valores por defecto antiguos se cambiaron una sola vez; lo que elijas después se respeta | `tests/ui.test.tsx` (tema), `tests/mobile.test.ts` (cambio único de valores por defecto); visor a 390, 700 y 1280 px, claro y oscuro: 19 pantallas sin desbordes |
| Academia con diagramas | Cada lección se muestra con el diagrama de su posición clave (con sus flechas y marcas), un resumen, cuántos pasos y ejercicios tiene y en qué estado vas. Arriba, el método explicado en tres etapas: entender (pasos 1–4), practicar (5–7) y comprobar (8–9) | `tests/diagram.test.ts`: las 48 lecciones tienen un diagrama con una posición válida; visor a 390, 700 y 1280 px |
| Inicio con racha y progreso visual | Arriba, un saludo con tu nivel (anillo de experiencia) y la racha con los siete días de la semana (hechos, hoy y los que faltan) y qué hacer para no perderla. La racha cuenta cualquier actividad (ejercicios, lecciones, problemas, contrarreloj y partidas) y se muestra cortada si pasó un día entero sin entrenar. La siguiente lección trae su diagrama y su módulo; «Hoy» muestra cuántas tareas llevas. «Tu progreso» en tarjetas: puntuación en partidas y en problemas con su minigráfica, lecciones dominadas y aciertos a la primera. Tu última partida con resultado, precisión y botón para revisarla; calendario de las últimas 12 semanas; conceptos para reforzar con su barra de dominio; las 15 medallas con icono y color (en gris y con candado las que faltan). Ideas tomadas de cómo Chess.com cuenta las rachas, según sus artículos públicos; diseño propio | `tests/home.test.tsx` (racha: sube, no se duplica, se corta; problemas y contrarreloj cuentan; tarjetas, última partida, calendario y medallas); visor: 390 y 1280 px, claro y oscuro, con progreso de prueba y sin progreso |
| Ejercicio del día | En el inicio, un ejercicio real de tus lecciones empezadas (o de los fundamentos), elegido por la fecha local: el mismo todo el día. Se resuelve en el tablero, cuenta como práctica y queda marcado como hecho al recargar o en otro dispositivo | `tests/daily.test.ts`; visor: resuelto con Ab5 y «Resuelto» tras recargar |
| Protección ante fallos | Si una pantalla falla aparece un aviso con «Reintentar», «Ir al inicio» y, en una partida, «Descartar la partida a medias», en vez de una página en blanco | `tests/boundary.test.tsx` |

## Limitaciones conocidas (honestas)

- **Motor desde jsDelivr**: en este entorno no hay salida a internet, así que la carga real
  desde cdn.jsdelivr.net no se pudo probar; se comprobó con el mismo archivo servido en local
  (las reglas de seguridad del visor lo permitieron). Si la red o el sitio lo bloquean, la app
  usa el motor interno (más débil) y Configuración lo indica.
- **Sincronización**: probada con la base de datos del emulador de claude.ai y con una base
  simulada. Funciona solo dentro de claude.ai y entre dispositivos con la misma cuenta.
  Fuera de claude.ai el progreso queda en el navegador (usa «Descargar copia»).
- **Vibración**: los iPhone no permiten vibrar desde una página web; la opción solo aparece
  donde el navegador lo admite.
- **Dictado por voz en la app del celular**: depende de que claude.ai ofrezca el micrófono a
  los artefactos en esa app; si no está, Vega se usa escribiendo.
- **Vega con Claude**: la respuesta real de Claude y la voz real solo se pueden oír abriendo la página en claude.ai (aquí se comprobó hasta el permiso de uso). Fuera de claude.ai usa la voz y el micrófono del navegador si existen.
- **Profesor con IA (servidor propio)**: no se probó con una llamada real a la API porque este entorno no tiene
  credenciales. El servidor, el saneado y el modo sin credenciales sí están probados.
- **Temas cubiertos dentro de otra lección**: cada tema de las páginas de módulo enlaza con la
  lección que lo enseña (`tests/topics.test.ts` comprueba que ninguno queda sin lección). Algunos
  no tienen lección propia sino una parte de otra: «Ventaja de espacio» y «Transición al final»
  están en «Cuándo cambiar piezas»; «Coordinación de piezas», en «Ataque al rey enrocado».
- **Triangulación**: se explica con texto y una pregunta en la lección de zugzwang, pero no tiene
  ejercicio de tablero. Se buscaron posiciones con Stockfish y ninguna era lo bastante limpia
  (una sola jugada correcta y fácil de explicar); no quise poner una dudosa.
- **Validación por motor**: cubre los ejercicios de «jugada». Los ejercicios de objetivo
  (dar mate en N, coronar) se juegan contra Stockfish en la app; las posiciones son legales
  y las ganadoras se comprobaron a mano con el motor, pero no hay prueba automática de que
  cada una se pueda ganar dentro del límite de jugadas.
- **Revisión en el visor**: el visor no carga Stockfish, así que las categorías se comprobaron con
  el motor interno, que es más débil (por ejemplo, llama «error grave» a 5.Cxe5 del mate de Legal).
  En claude.ai la revisión usa Stockfish.
- **Problemas por tema**: son los 199 problemas de las lecciones, no una base grande como la
  de Lichess (este entorno no tiene acceso a ella). La dificultad de cada uno sale de su nivel,
  no de cuánta gente lo resolvió.
- **Rivales**: los personajes son inventados. El estilo cambia preferencias entre jugadas
  parecidas; no imitan a jugadores reales.
- **No incluido**: partidas en línea contra otras personas, torneos y clubes (necesitan un
  servidor con cuentas) y juegos de piezas nuevos (necesitan dibujos con licencia).
- **Partidas de Carlsen**: son las 2.851 partidas de una colección pública (2001–2019), no todas
  las que jugó: faltan las de 2020 en adelante y la mayoría de sus partidas en línea. El ritmo
  (clásica, rápida, relámpago, exhibición) se deduce del nombre del torneo, así que alguna
  partida puede estar mal clasificada. El análisis es de Stockfish 16 con 40.000 nodos por
  posición (unos segundos de motor en total por partida): fiable para errores claros, menos
  para matices de pocas centésimas. Las ideas y los consejos son una interpretación de la app
  a partir de las cifras, no frases ni opiniones de Carlsen. En el visor, «Adivina sus jugadas»
  juzga tu alternativa con el motor interno (más débil); en claude.ai usa Stockfish.
- El paquete JS principal pesa ~670 KB (sin dividir en trozos); funciona, pero se podría
  cargar por partes.

## Pendiente (siguientes fases)

1. Un ejercicio de tablero de triangulación y lecciones propias para espacio y transición al final.
2. Prueba automática de los ejercicios de objetivo contra el motor.
3. Probar el profesor IA con credenciales reales.
4. División del paquete JS por rutas.

## Registro de verificación de esta fase

Lecciones que faltaban (26-12-2026):

- 18 lecciones nuevas (de 30 a 48): siete de táctica (desviación, atracción, eliminación del
  defensor, sobrecarga, interferencia, jugadas intermedias, piezas atrapadas), cuatro de
  estrategia (puestos avanzados, estructuras de peones, alfil bueno y malo, cuándo cambiar), dos
  de medio juego (ataque al rey enrocado, rupturas y juego de minorías), dos de finales (zugzwang,
  piezas menores) y tres de mate (árabe y Anastasia, Boden y asfixiado, escalera).
- Cada posición se comprobó con Stockfish 16 (`scripts/lessons/check_lessons.py`, de 500.000 a
  3.000.000 de nodos): la solución es la mejor jugada o está a menos de 40 centipeones, cada
  respuesta de la línea es la mejor defensa y ninguna jugada de las demostraciones pierde más de
  150 centipeones (salvo las que enseñan a propósito qué pasa si se juega mal). Las posiciones que
  fallaron se rehicieron (por ejemplo, un alfil que quedaba colgado o un mate en la última fila
  que estropeaba la idea).
- También se corrigieron ejercicios antiguos que el motor señaló: la posición de la séptima fila
  (Td8 ya era mate), varias de horquilla, clavada y ataque descubierto, y las dos enfiladas de dama
  contra torre, que ahora tienen el material igualado (en una se acepta también …Dh8, que clava la
  torre y la gana igual).
- Las páginas de módulo ya no adivinan qué temas faltan por la primera palabra del título: cada
  tema dice qué lección lo enseña y enlaza con ella.
- `npx tsc --noEmit`: sin errores. `npm test`: 185 pruebas pasan (1 omitida a propósito).
- `npm run validate:engine`: 160 ejercicios, sin problemas. Ahora, si a profundidad 14 un ejercicio
  parece dudoso, el script lo vuelve a mirar a profundidad 20 antes de avisar: a profundidad 14 no
  veía un mate en 8 de la lección de interferencia y valoraba mal un puesto avanzado (Stockfish 16
  completo confirmó que las dos soluciones son la mejor jugada).
- Visor de claude.ai a 390 y 1280 px: las seis páginas de módulo y las 14 lecciones nuevas o
  cambiadas, sin desbordes ni errores; los temas se ven como enlaces a su lección.

Inicio con racha y progreso visual (25-12-2026):

- `npx tsc -b`: sin errores. `npm test`: 165 pruebas pasan (1 omitida a propósito).
- Inicio a 1280 y 390 px, en claro y oscuro, con un progreso de prueba (racha de 4 días, 8 partidas,
  24 problemas, 6 medallas) y sin progreso; 26 pantallas sin desbordes a 390 y 1280 px.
- La página de inicio de Chess.com no se pudo abrir desde aquí (la red no la permite y exige iniciar
  sesión): la comparación se hizo con sus artículos públicos sobre rachas y la página de inicio.

Ideas de Carlsen como fichas con posiciones reales (25-12-2026):

- `npx tsc -b`: sin errores. `npm test`: 161 pruebas pasan (1 omitida a propósito).
- Portada de la sección y página de una idea a 1280 y 390 px, en claro y oscuro; 26 pantallas sin
  desbordes a 390 y 1280 px. Las posiciones de las fichas salen del mismo análisis (sin datos nuevos
  de las partidas: solo cambió el índice).

Reproductor de partidas (25-12-2026):

- `npx tsc -b`: sin errores. `npm test`: 161 pruebas pasan (1 omitida a propósito).
- Visor a 1280 px: «Reproducir» avanza, «Rápido» acelera, se detiene solo en 38.Tc1 (momento clave)
  con su aviso, «Seguir» continúa, tocar una jugada pausa, el espacio reproduce y pausa. Celular
  (390 px) en claro y oscuro; 26 pantallas sin desbordes a 390 y 1280 px.
- La narración usa la voz de claude.ai (o la del navegador); en el visor solo se comprobó que
  aparece la opción, no se escuchó.

Partidas de Carlsen (24-12-2026):

- Análisis: las 2.851 partidas, sin errores (Stockfish 16, 4 procesos, ~1 h 20 min).
- `npx tsc -b`: sin errores. `npm test`: 155 pruebas pasan (1 omitida a propósito); la de las
  partidas de Carlsen reproduce las 2.851 partidas en ~40 s.
- Visor de claude.ai a 390, 700 y 1280 px: 26 pantallas sin desbordes ni errores (las 22 de antes
  y 4 de Carlsen); inicio de la sección y una partida revisados también en oscuro.
- «Adivina sus jugadas»: la misma jugada suma 3 puntos; «Ver la jugada», 0; otra jugada la juzga
  el motor y la flecha toma su color.
- Gráfica de ventaja rehecha (también en la revisión de tus partidas): se ve desde Carlsen (o desde
  ti), con «Ventaja de…» arriba y abajo, cada zona en su color, números de jugada, quién va mejor
  en la jugada actual y en la que señalas con el ratón o el dedo, y leyenda de los puntos. Antes era
  una franja oscura sin etiquetas, con la explicación en un texto aparte.
- Corregido: títulos de ideas que con los datos completos ya no eran ciertos (por ejemplo, «Gana
  finales que parecen tablas»: el 80% de esos finales terminaron en tablas; ahora dice cuántos
  ganó y cuántos perdió), «2851» sin punto de miles y la coma separada en la tabla por año.

Diseño más didáctico (24-12-2026):

- `npx tsc -b`: sin errores. `npm test`: 148 pruebas pasan (1 omitida a propósito).
- Visor de claude.ai a 390, 700 y 1280 px: 22 pantallas sin desbordes ni errores; Inicio, Academia, lección y Finales revisados también en oscuro.
- Lección de la horquilla: un intento fallido muestra ✕ en d6 y el acierto, ✓ en c7 con «¡Resuelto! +2 XP».
- Revisión del mate de Legal: «?? Error grave» sobre e5 y «★ La mejor» sobre d5 (con el motor interno del visor; ver limitaciones).
- Corregido: el comentario de la revisión repetía «La mejor era…» dos veces.

Problemas, rivales y aperturas (24-12-2026):

- `npx tsc -b`: sin errores. `npm test`: 144 pruebas pasan (1 omitida a propósito).
- Visor de claude.ai a 390, 700 y 1280 px: 22 pantallas sin desbordes ni errores.
- Problemas: uno resuelto con pistas cuenta como fallado y baja la puntuación; el siguiente es otro.
- Partida contra Lucía (nivel 4): saludo al empezar, nombre y estilo en su barra, respuesta legal a 1.e4.
- Mis partidas con partidas de ejemplo: nombre de cada apertura y tabla de puntos por apertura.

Comparación con Chess.com y Lichess (24-12-2026):

- Añadidos: contrarreloj, puntuación estimada, Mis partidas con gráfica e historial, revisión con categorías.
- `npx tsc -b`: sin errores. `npm test`: 134 pruebas pasan (1 omitida a propósito).
- Visor de claude.ai a 390, 700 y 1280 px: 20 pantallas sin desbordes ni errores.
- Corregido: el comentario de cada jugada en el informe tenía un punto de más.

Academia más didáctica (24-12-2026):

- `npx tsc -b`: sin errores. `npm test`: 127 pruebas pasan (1 omitida a propósito).
- Visor de claude.ai a 390, 700 y 1280 px: 19 pantallas sin desbordes ni errores; Academia revisada en claro y oscuro.

Segundo rediseño (24-12-2026):

- `npx tsc -b`: sin errores. `npm test`: 125 pruebas pasan (1 omitida a propósito).
- Visor de claude.ai a 390, 700 y 1280 px: 19 pantallas sin desbordes ni errores; tema oscuro revisado.
- Ejercicio del día resuelto en el tablero del visor y conservado tras recargar.
- Corregido: «hoy» se calculaba en UTC; en Chile, después de las 21:00 ya contaba como el día siguiente.

Primer rediseño (24-12-2026):

- `npx tsc -b`: sin errores. `npm test`: 121 pruebas pasan (1 omitida a propósito).
- Visor de claude.ai a 390×844 y 1280×820, en claro y en oscuro: 19 pantallas sin desbordes
  ni errores; capturas antes y después de Inicio, Academia, lección, partida, práctica y
  configuración. La lección de la horquilla ya no muestra el tablero girado ni de 900 px de alto.

Fase anterior:

- `npx tsc -b`: sin errores.
- `npm test`: 120 pruebas pasan (antes 97) (1 omitida a propósito: imprime respuestas solo si `PRINT=1`).
- Visor de claude.ai (emulador) a 390×844 y 1280×860: 19 pantallas sin desbordes ni errores;
  partida con reloj 5+3, confirmación, recarga y continuación con los tiempos exactos;
  práctica rápida; sincronización «Sincronizado». Se corrigieron: Configuración se salía de
  la pantalla en el celular, una jugada repetida por un toque doble podía romper la partida,
  y el reloj guardado perdía el incremento y lo pensado antes de recargar.
- `npm run validate:engine`: 95 ejercicios, sin problemas. Corrigió 5 posiciones ilegales
  (una pieza ya daba jaque al bando que no movía) y quitó soluciones malas: Cf3 permitía
  …Dxf2 mate, Cb5 dejaba el caballo atrapado, Cc5+ no ganaba la dama (…De7), …d6 permitía
  Cg5 y Tae1 dejaba colgado a2.
- `npm run build`: correcto.
- Playwright: las 30 lecciones y las páginas principales se renderizan en escritorio y móvil
  sin errores; el ejercicio de jaque descubierto se resolvió en el tablero.
