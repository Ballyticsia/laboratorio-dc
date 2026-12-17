# Seguimiento del proyecto — Chess Mastery AI

Última actualización: 17-12-2026.

## Terminado y verificado

| Área | Qué hay | Cómo se verificó |
|---|---|---|
| Núcleo de reglas | chess.js para legalidad, FEN, SAN; análisis propio (piezas colgadas, intercambio estático, zona del rey, horquillas, clavadas, enfiladas, descubiertos, jaque doble) | `tests/rules.test.ts` |
| Motor | Stockfish 19 lite (WASM) en un Web Worker; motor JS de respaldo si el WASM no carga | Navegador: Configuración muestra «Stockfish (WebAssembly)»; laboratorio muestra las 3 mejores jugadas |
| Clasificación de jugadas | excelente / buena / razonable / imprecisión / error / error grave por pérdida en centipeones; las jugadas razonables no se marcan como error | `tests/rules.test.ts`, partida guiada en navegador |
| Currículo | 30 lecciones, niveles 0–7, cada una con los 9 pasos (intuitiva, técnica, demostración, ejemplo, guiado, independiente, corrección razonada, transferencia, evaluación) | `tests/curriculum.test.ts` (estructura, legalidad de todas las jugadas) |
| Calidad de los ejercicios | 95 ejercicios de jugada revisados con Stockfish; posiciones legales | `npm run validate:engine` → «Sin problemas»; test de posiciones legales |
| Progreso | dominio por concepto, repaso espaciado (SM-2), historial de errores convertido en ejercicios, XP, logros, meta diaria; exportar/importar | `tests/progress.test.ts` |
| Páginas | Inicio, Academia, Profesor, Pensar, Tácticas, Estrategia, Medio juego, Finales, Mate, Visualización, Laboratorio, Aperturas, Jugar (guiado, semiguiado o independiente; blancas o negras; dificultad ajustable), Análisis, Errores, Desafíos y exámenes, Diagnóstico, Configuración | `tests/ui.test.tsx`; Playwright en 1366 px y iPhone 13: sin errores ni desbordes |
| Aperturas | Italiana, Española, Escocesa, Londres, Gambito de dama (blancas); Siciliana, Francesa, Caro-Kann (negras): ideas por jugada, plan de peones, trampas, práctica con desvíos juzgados por el motor | `tests/content.test.ts` (líneas legales); navegador |
| Profesor IA | servidor propio con la clave fuera del cliente; las jugadas que cita la IA se validan contra jugadas legales, líneas del motor y la partida | `tests/server.test.ts` (saneado, /api/health) |
| Profesor offline | explicaciones, 5 pistas progresivas, plan sugerido, conceptos detectados | pruebas de interfaz y uso en navegador |
| Vega, asistente de voz | Habla durante las partidas: saluda, comenta tus jugadas y las del rival, avisa de amenazas y del final; responde preguntas (con Claude dentro de claude.ai, sin clave; si no, servidor propio o modo offline); entiende jugadas dictadas («caballo a f3», «enroque corto»), «silencio», «repite»; micrófono con botón o barra espaciadora; ajustes de voz, velocidad y cuánto habla | `tests/voice.test.ts` (dictado, lectura, saneado de jugadas, comentarios); `tests/ui.test.tsx` (jugada dictada en una partida); visor de claude.ai: saludo, comentarios y permiso para usar Claude |
| Accesibilidad | tema claro/oscuro, paleta para daltonismo, coordenadas, notación en español o inglés | navegador |

## Limitaciones conocidas (honestas)

- **Vega con Claude**: la respuesta real de Claude y la voz real solo se pueden oír abriendo la página en claude.ai (aquí se comprobó hasta el permiso de uso). Fuera de claude.ai usa la voz y el micrófono del navegador si existen.
- **Profesor con IA (servidor propio)**: no se probó con una llamada real a la API porque este entorno no tiene
  credenciales. El servidor, el saneado y el modo sin credenciales sí están probados.
- **Temas sin lección propia todavía** (la app los muestra como «en preparación», no como
  terminados): desviación, atracción, eliminación del defensor, sobrecarga, interferencia,
  jugadas intermedias, piezas atrapadas; casillas fuertes, estructuras de peones, alfil
  bueno y malo, cuándo cambiar, espacio; todo el módulo de medio juego (ataque al rey,
  coordinación, minorías, rupturas, transición); peones pasados, zugzwang y triangulación,
  piezas menores en finales; mates árabe, Anastasia, Boden y asfixiado.
- **Validación por motor**: cubre los ejercicios de «jugada». Los ejercicios de objetivo
  (dar mate en N, coronar) se juegan contra Stockfish en la app; las posiciones son legales
  y las ganadoras se comprobaron a mano con el motor, pero no hay prueba automática de que
  cada una se pueda ganar dentro del límite de jugadas.
- El paquete JS principal pesa ~520 KB (sin dividir en trozos); funciona, pero se podría
  cargar por partes.

## Pendiente (siguientes fases)

1. Lecciones para los temas «en preparación» de la lista anterior.
2. Prueba automática de los ejercicios de objetivo contra el motor.
3. Probar el profesor IA con credenciales reales.
4. División del paquete JS por rutas.

## Registro de verificación de esta fase

- `npx tsc -b`: sin errores.
- `npm test`: 97 pruebas pasan (tras añadir a Vega; antes 69) (1 omitida a propósito: imprime respuestas solo si `PRINT=1`).
- `npm run validate:engine`: 95 ejercicios, sin problemas. Corrigió 5 posiciones ilegales
  (una pieza ya daba jaque al bando que no movía) y quitó soluciones malas: Cf3 permitía
  …Dxf2 mate, Cb5 dejaba el caballo atrapado, Cc5+ no ganaba la dama (…De7), …d6 permitía
  Cg5 y Tae1 dejaba colgado a2.
- `npm run build`: correcto.
- Playwright: las 30 lecciones y las páginas principales se renderizan en escritorio y móvil
  sin errores; el ejercicio de jaque descubierto se resolvió en el tablero.
