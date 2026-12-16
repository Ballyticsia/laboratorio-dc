# Cyber Mastery AI — Mi academia personal de hacking ético y ciberseguridad

Academia interactiva en español que enseña desde cero: computación, Linux, programación, redes, fundamentos de ciberseguridad, seguridad de aplicaciones web y metodología de evaluación autorizada. Todo lo práctico ocurre **dentro de la plataforma**: terminal simulada, Python aislado en el navegador, base de datos SQLite de laboratorio, simulador de redes y registros sintéticos.

> El estado detallado (qué está hecho, qué falta, qué se verificó y las limitaciones) está en [ESTADO.md](./ESTADO.md).

## Requisitos

- Node.js 20 o superior (probado con Node 22).
- Un navegador moderno (Chrome, Edge, Firefox o Safari recientes).
- Opcional, solo para el tutor dinámico con IA: una cuenta de Claude Console.

## Instalación

```bash
cd cyber-mastery
npm install        # instala dependencias y copia los motores de Python y SQLite a public/vendor
npm run build      # compila la aplicación en dist/
npm start          # abre http://127.0.0.1:8787
```

El servidor escucha solo en `127.0.0.1` (tu propio equipo). Puedes cambiar el puerto con `PORT=9000 npm start`.

### Activar el tutor dinámico (opcional)

Sin credenciales, la academia funciona completa con el **modo educativo preprogramado** (pistas, explicación de errores, manual de comandos, glosario). Para activar el tutor con IA:

```bash
ant auth login                 # inicia sesión con tu cuenta de Claude Console (recomendado)
# o bien:
export ANTHROPIC_API_KEY=...   # una clave de API creada en Claude Console
npm start
```

- La clave **solo** la lee el servidor local (`server/server.mjs`). Nunca se envía al navegador ni se guarda en el código.
- El tutor usa el modelo `claude-opus-5-5` con *fallback* del lado del servidor activado (`fallbacks: "default"`): si el modelo declina una solicitud por política, la API reintenta con su modelo de respaldo predeterminado. Si prefieres desactivarlo, quita las líneas `betas` y `fallbacks` en `server/server.mjs`.
- Usar la API tiene costo según tu plan de Claude Console. La academia limita el uso a 20 preguntas por minuto.
- Si usas Claude Code y te avisa que su propia sesión (`/login`) está por expirar o expiró, vuelve a ejecutar `/login` antes de seguir; si no, Claude Code podría pasar a usar la sesión de `ant auth login`, lo que factura esa conversación a la organización de Claude Console.

### Desarrollo

```bash
npm run dev        # Vite en http://localhost:5173 (recarga en caliente)
npm start          # en otra terminal, si quieres el tutor dinámico durante el desarrollo (Vite reenvía /api)
```

## Pruebas

```bash
npm test           # motores (shell, red, adaptativo, progreso), integridad del contenido, CTF y seguridad del servidor
npm run build && npm run e2e   # navegador real (Chromium) en escritorio y móvil
```

La prueba de extremo a extremo necesita Playwright con Chromium instalado. No llama a la API de Claude.

## Cómo usar la academia

1. **Inicio → Evaluaciones → Evaluación diagnóstica.** Diez preguntas sin nota; si no sabes, elige «No lo sé todavía».
2. **Mi ruta de aprendizaje.** Fases 0 a 8. Cada lección se desbloquea al dominar (≥ 60 %) sus prerrequisitos.
3. **Lecciones de 14 pasos.** Qué es, para qué sirve, por qué existe, cómo funciona, analogía, visual, explicación técnica, ejemplo, demostración interactiva, práctica guiada, práctica independiente, corrección, aplicación en ciberseguridad y evaluación. Los términos subrayados abren el glosario. Cada lección tiene botones «Explícamelo desde cero» y «Quiero entenderlo técnicamente».
4. **Profesor (botón flotante).** Conoce la lección, el ejercicio, tu código y tus errores recientes. Las respuestas se etiquetan como «Tutor dinámico (IA)» o «Explicación preprogramada».
5. **Laboratorios.** Siete misiones con validación automática: terminal, primer programa, red con fallos, investigación de incidente, corrección de inyección SQL, evaluación integral con informe y búsqueda en registros.
6. **Mis errores / Refuerzo / Repaso.** Los errores se clasifican por concepto; si fallas varias veces seguidas un concepto, se propone refuerzo antes de avanzar. Lo que resuelves vuelve en repaso espaciado.
7. **Mi progreso.** Nivel, árbol de habilidades, horas de estudio activo, meta semanal, logros, exportar/importar respaldo.

Tu progreso se guarda solo en el navegador (localStorage). Usa «Mi progreso → Exportar respaldo» para no perderlo.

## Seguridad y aislamiento

- **Terminal:** simulada en memoria. No ejecuta nada en tu computador; `sudo` está deshabilitado.
- **Python:** Pyodide (CPython en WebAssembly) dentro de un Web Worker. Antes de ejecutar tu código se eliminan `fetch`, `XMLHttpRequest`, `WebSocket`, `importScripts` y otras salidas de red (también en la cadena de prototipos), y el código no puede importar los puentes hacia JavaScript (`js`, `pyodide`). Límite de 6 segundos: si se excede, el worker se termina y se reinicia. El sistema de archivos es virtual.
- **SQLite de laboratorio:** base en memoria con datos ficticios, recreada en cada ejecución.
- **Servidor:** solo en `127.0.0.1`; Content-Security-Policy estricta (`connect-src 'self'`, sin `eval` de JavaScript), protección contra recorrido de rutas, límite de 64 KB por petición, verificación de origen y límite de frecuencia.
- **Ética:** las técnicas ofensivas solo se practican en las aplicaciones de laboratorio incluidas, con datos ficticios. Evaluar sistemas ajenos sin autorización escrita es ilegal.
- **Certificados:** los logros y constancias son internos; no son acreditaciones profesionales reconocidas.

## Estructura

```
cyber-mastery/
├── server/server.mjs          servidor local: estáticos + tutor dinámico (clave solo aquí)
├── scripts/copy-runtimes.mjs  copia Pyodide y sql.js a public/vendor
├── src/
│   ├── data/                  currículo, lecciones, glosario, misiones, CTF, incidente, proyectos
│   ├── engine/                shell simulada, red, motor adaptativo, progreso, Python, tutor
│   ├── workers/               worker de Python aislado
│   ├── components/            terminal, editor, ejercicios, widgets, simulador de red, tutor
│   └── pages/                 páginas de las 23 secciones
└── tests/                     pruebas del servidor y prueba e2e en navegador
```
