# Chess Mastery AI — academia personal de ajedrez

Aplicación web (React + TypeScript) para aprender ajedrez **pensando**, no memorizando:
lecciones con método de 9 pasos, profesor que explica cada jugada, partidas contra Stockfish,
laboratorio de posiciones, entrenamiento de visualización, aperturas por ideas, finales,
academia de mate, análisis de tus partidas e historial de errores con repaso espaciado.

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

- `tests/rules.test.ts`: enroque, captura al paso, promoción, ahogado, mate, clavadas,
  FEN ilegales, notación y detección de tácticas.
- `tests/curriculum.test.ts` y `tests/content.test.ts`: cada lección tiene los 9 pasos,
  todas las jugadas de demostraciones, aperturas y soluciones son legales, y ninguna
  posición deja en jaque al bando que no mueve.
- `tests/progress.test.ts`: repaso espaciado, dominio, errores, exportar/importar.
- `tests/server.test.ts`: saneado de jugadas de la IA y endpoints del servidor.
- `tests/ui.test.tsx`: todas las rutas se renderizan; un ejercicio registra el intento.
- `validate:engine`: Stockfish evalúa cada ejercicio de jugada y avisa si la solución
  no está cerca de la mejor jugada (se ejecuta aparte porque Stockfish no arranca
  dentro del ejecutor de pruebas).

## Datos

El progreso se guarda en `localStorage` del navegador. En **Configuración** puedes
exportarlo a un archivo JSON, importarlo en otro equipo o reiniciarlo.

## Estado del proyecto

Ver [PROYECTO.md](PROYECTO.md): qué está terminado, qué falta y cómo se verificó.

## Licencias de terceros

- Stockfish 19 (paquete `stockfish`): GPL-3.0.
- Piezas «cburnett»: CC BY-SA 3.0 (Colin M. L. Burnett).
- chess.js: BSD-2-Clause.
