# Chess Mastery AI — academia personal de ajedrez

Aplicación web (React + TypeScript) para aprender ajedrez **pensando**, no memorizando:
lecciones con método de 9 pasos, profesor que explica cada jugada, partidas contra Stockfish,
laboratorio de posiciones, entrenamiento de visualización, aperturas por ideas, finales,
academia de mate, problemas por tema con su propia puntuación, contrarreloj de problemas con
récord, diez rivales con nombre y estilo de juego, puntuación estimada al estilo Elo, nombre de
la apertura mientras juegas y resultados por apertura, revisión de tus partidas con precisión y
jugadas por categoría, historial de errores con repaso espaciado, y las partidas de Carlsen
analizadas jugada a jugada (con ideas de juego sacadas de los datos, un modo para adivinar
sus jugadas y un reproductor con pausa en los momentos clave y narración opcional). Diseño didáctico: color e
icono por módulo, profesor dibujado que explica cada paso, y ✓/✕ e iconos de categoría sobre el
tablero.

Pensada también para el **celular**: partida a pantalla completa con relojes, arrastre con
el dedo, confirmación de jugadas, práctica rápida de 3–10 minutos y progreso sincronizado
entre dispositivos cuando se usa dentro de claude.ai.

Todo lo esencial funciona **sin conexión y sin API de pago**: el motor (Stockfish 19 en
WebAssembly) corre en tu navegador y el profesor tiene un modo offline basado en reglas.
El profesor con IA (Claude) es opcional y se conecta a través de un servidor propio.

## Requisitos

- Node.js 20 o superior (probado con Node 22).

## Puesta en marcha

```bash
cd chess-mastery
npm install          # también copia Stockfish y las piezas a public/
npm run dev          # http://localhost:5173
```

Versión de producción:

```bash
npm run build        # comprueba tipos y genera dist/
npm run preview      # sirve dist/ en http://localhost:4173
```

`dist/` es una web estática con rutas relativas: se puede publicar en cualquier carpeta
o en GitHub Pages.

## Profesor con IA (opcional)

La clave nunca llega al navegador: la app habla con `server/tutor-server.mjs`, que guarda
la credencial y comprueba cada jugada que menciona la IA contra las jugadas legales, las
líneas del motor y la partida (las que no existen se eliminan antes de mostrarse).

```bash
ant auth login       # o define ANTHROPIC_API_KEY
npm run server       # http://localhost:8787 (dev y preview ya redirigen /api ahí)
```

Sin credenciales, `/api/health` responde `ai: false` y la app usa el profesor offline.
En **Configuración** verás qué motor y qué profesor están activos.

## Pruebas

```bash
npm test                   # pruebas unitarias, de integración y de interfaz (vitest)
npm run validate:engine    # revisa con Stockfish las soluciones de los ejercicios
```

Para una revisión más a fondo de las lecciones con Stockfish 16 (solución, defensa del rival,
demostraciones y alternativas), ver `scripts/lessons/README.md`.

- `tests/rules.test.ts`: enroque, captura al paso, promoción, ahogado, mate, clavadas,
  FEN ilegales, notación y detección de tácticas.
- `tests/curriculum.test.ts` y `tests/content.test.ts`: cada lección tiene los 9 pasos,
  todas las jugadas de demostraciones, aperturas y soluciones son legales, y ninguna
  posición deja en jaque al bando que no mueve.
- `tests/topics.test.ts`: cada tema de las páginas de módulo enlaza con una lección que existe
  y ninguno queda sin lección.
- `tests/progress.test.ts`: repaso espaciado, dominio, errores, exportar/importar.
- `tests/server.test.ts`: saneado de jugadas de la IA y endpoints del servidor.
- `tests/ui.test.tsx`: todas las rutas se renderizan; un ejercicio registra el intento;
  Vega juega una jugada dictada; reinicio con confirmación; práctica rápida; partida
  guardada dañada.
- `tests/sync.test.ts`: combinación del progreso entre dispositivos y sincronización con
  una base de datos simulada (no escribe antes de leer, no repite escrituras).
- `tests/mobile.test.ts`: relojes, material capturado, práctica rápida, ajustes nuevos y
  personalidades de Vega.
- `tests/rush.test.ts`: la contrarreloj usa problemas reales de los ocho niveles, sube de
  dificultad y conserva el récord al sincronizar.
- `tests/rating.test.ts`: la puntuación estimada solo cuenta partidas sin ayuda y sube más
  al ganar a rivales más fuertes.
- `tests/puzzles.test.ts`: los problemas por tema eligen uno cercano a tu puntuación, no
  repiten los recientes y la puntuación sube más al resolver uno difícil.
- `tests/personas.test.ts`: un rival por nivel; el estilo cambia sus preferencias (el agresivo,
  jaques y capturas; el sólido, enrocar) y siguen jugando jugadas legales.
- `tests/openings-names.test.ts`: las 100 líneas de aperturas son legales y se reconocen
  también por transposición.
- `tests/visual.test.tsx`: colores e iconos de cada módulo y paso, iconos sobre el tablero,
  etapas de la lección y la experiencia que se anuncia.
- `tests/carlsen.test.tsx`: las partidas de Carlsen son legales, cada posición tiene su
  evaluación, las cifras de las ideas se recalculan igual en TypeScript que en el script que
  las genera, las explicaciones salen de los hechos y la página funciona.
- `tests/playback.test.tsx`: el reproductor de partidas (avance, pausa, velocidad, momentos clave, teclado).
- `tests/diagram.test.ts` y `tests/daily.test.ts`: diagramas de la academia y ejercicio del día.
- `tests/boundary.test.tsx`: aviso cuando una pantalla falla.
- `validate:engine`: Stockfish evalúa cada ejercicio de jugada y avisa si la solución
  no está cerca de la mejor jugada (se ejecuta aparte porque Stockfish no arranca
  dentro del ejecutor de pruebas).

## Datos

El progreso se guarda en `localStorage` del navegador. Dentro de claude.ai además se
sincroniza con tu espacio privado del artefacto, así continúas en el celular lo que
empezaste en el computador (se puede desactivar en **Configuración**). Allí también puedes
descargar o copiar una copia de seguridad, importarla o reiniciar el progreso (tus ajustes
se conservan).

### Partidas de Carlsen

`public/carlsen/` contiene las partidas y su análisis; la app los descarga solo al abrir esa
sección (el índice y, al abrir una partida, el archivo de 100 partidas que la contiene). Se
generan con dos scripts (necesitan `python-chess` y Stockfish):

```bash
curl -LO https://raw.githubusercontent.com/goatchess/goatchess.github.io/master/pgn/Carlsen.pgn
python3 -I scripts/carlsen/analyze.py Carlsen.pgn all.jsonl 40000   # ~1 h 15 min con 4 núcleos
python3 -I scripts/carlsen/build_data.py Carlsen.pgn all.jsonl public/carlsen
```

`analyze.py` guarda la evaluación de Stockfish y su mejor jugada para cada posición de cada
partida (se puede interrumpir y seguir). `build_data.py` calcula la pérdida y la categoría de
cada jugada (con la misma regla que la revisión de tus partidas), las cifras de las ideas, la
evolución por año y las colecciones. Las explicaciones de cada jugada se escriben en la app a
partir de hechos (`src/carlsen/explain.ts`); «Cómo pensarlo» es una interpretación de la app,
no lo que Carlsen dijo.

## Diseño

- Tipografía: Schibsted Grotesk (títulos e interfaz) y Literata (texto de las lecciones),
  empaquetadas con `@fontsource`, sin cargar nada de Google Fonts.
- Iconos: `lucide-react`.
- Navegación: cabecera con cinco secciones y pestañas por sección (`SECTIONS` en `src/App.tsx`).
- Colores en `src/styles/app.css`: tokens por tema en `[data-ui='light']` y `[data-ui='dark']`
  (la app usa su propio atributo para no pisar el `data-theme` de claude.ai) y el acento en
  `--accent-l` / `--accent-d` según `[data-accent]`.
- Tamaño del tablero: `--board-max` (nunca más alto que la pantalla).

## Estado del proyecto

Ver [PROYECTO.md](PROYECTO.md): qué está terminado, qué falta y cómo se verificó.

## Licencias de terceros

- Stockfish 19 (paquete `stockfish`) y Stockfish 10 asm.js (cargado desde jsDelivr dentro
  de claude.ai): GPL-3.0.
- Piezas «cburnett»: CC BY-SA 3.0 (Colin M. L. Burnett).
- chess.js: BSD-2-Clause.
- Schibsted Grotesk y Literata: SIL Open Font License 1.1.
- Lucide: ISC.
- Partidas de Carlsen: colección `Carlsen.pgn` de goatchess (github.com/goatchess/goatchess.github.io),
  licencia MIT (copia en `public/carlsen/LICENSE-goatchess.txt`). Análisis propio con Stockfish 16
  (GPL-3.0), que se usa solo para generar los datos y no se distribuye con la app.
