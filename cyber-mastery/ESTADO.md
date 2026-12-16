# Estado del proyecto — Cyber Mastery AI

Última actualización: 16 de diciembre de 2026. Versión: MVP funcional + lecciones de bucles y funciones.

Leyenda: ✅ completado y verificado · 🟡 completado con limitaciones · ⏳ pendiente / planificado

## 1. Secciones del menú (23)

| Sección | Estado | Qué hay realmente |
|---|---|---|
| Inicio | ✅ | Nivel, estadísticas, recomendaciones adaptativas (diagnóstico, refuerzo, repaso, siguiente lección, misión, meta semanal). |
| Mi ruta de aprendizaje | ✅ | Fases 0–8 con temario completo; lecciones con bloqueo por prerrequisitos. |
| Profesor personal de IA | 🟡 | Chat con contexto (lección, ejercicio, código, errores, terminal). Modo preprogramado verificado; modo IA verificado solo con cliente simulado (ver §4). |
| Fundamentos de computación (F0) | ✅ | 3 lecciones: computador, binario, archivos y rutas. |
| Academia Linux (F1) | ✅ | 3 lecciones: terminal, navegación, permisos (con ejercicios de terminal validados). |
| Academia de programación (F2) | 🟡 | 5 lecciones: variables, condicionales, bucles, funciones (Python) y SQL. ⏳ Listas y diccionarios a fondo, errores y archivos, Bash, HTML/CSS/JS y C. |
| Academia de redes (F3) | 🟡 | 2 lecciones: qué es una red, direcciones IP. ⏳ DNS, DHCP, TCP/UDP, HTTP en detalle, etc. |
| Fundamentos de ciberseguridad (F4) | 🟡 | 1 lección: tríada CIA y riesgo. ⏳ Resto del temario. |
| Seguridad de aplicaciones web (F5) | 🟡 | 1 lección: inyección SQL (demo vulnerable + corrección con pruebas). ⏳ XSS, CSRF, control de acceso, etc. |
| Laboratorios virtuales | ✅ | 7 misiones con objetivos, prerrequisitos, material, pistas y validación automática. |
| Terminal interactiva | ✅ | Shell simulada con ~35 comandos, tuberías, redirecciones, variables, permisos, `man`, `explain`. |
| Editor de código | ✅ | CodeMirror + Python real (Pyodide) aislado; entradas para `input()`, explicación de errores, guardado. |
| Simulador de redes | ✅ | Topología editable (IP, prefijo, puerta de enlace, DNS, cables); ARP/ICMP/DNS/TCP/HTTP paso a paso. |
| Desafíos y CTF educativos | ✅ | 6 retos resolubles dentro de la plataforma; cada respuesta probada automáticamente. |
| Análisis forense | 🟡 | Integridad con SHA-256 real y construcción de cronología. ⏳ Imágenes de disco y memoria. |
| Blue Team (F7) | 🟡 | Laboratorio de reglas de detección sobre registros sintéticos; temario de fase. ⏳ Lecciones de 14 pasos. |
| Seguridad ofensiva autorizada (F6) | 🟡 | Metodología, verificador de alcance (CIDR), enlaces a Misiones 5 y 6. ⏳ Lecciones de 14 pasos. |
| Proyectos prácticos | 🟡 | 1 proyecto con pruebas automáticas (analizador de registros SSH). 10 proyectos diseñados, aún sin laboratorio. |
| Biblioteca de conocimientos | ✅ | Fuentes oficiales por área (GNU, Python, SQLite, MDN, RFC, IANA, OWASP, CWE, CVE, NIST, MITRE). |
| Glosario interactivo | ✅ | 54 términos: definición simple y profesional, analogía, ejemplo, relación con seguridad, relacionados y referencias. |
| Mis errores | ✅ | Errores agrupados por concepto con diagnóstico y acceso a refuerzo. |
| Evaluaciones | ✅ | Diagnóstico (con «No lo sé»), 5 evaluaciones acumulativas, historial. Evaluación práctica en lecciones y misiones. |
| Mi progreso | ✅ | Nivel, árbol de habilidades, horas activas, meta semanal editable, gráfico de 14 días, logros, exportar/importar/reiniciar. |
| Fase 8 (avanzado) | ⏳ | Solo temario planificado. |

Contenido actual: 15 lecciones completas de 14 pasos, 126 ejercicios (17 de programación con pruebas automáticas; incluye el banco de refuerzo), 18 habilidades, 7 misiones, 6 CTF, 11 proyectos (1 disponible), 54 términos del glosario, 14 logros, 13 visualizaciones interactivas.

## 2. Misiones

| Misión | Validación automática |
|---|---|
| 1. Mi primera terminal | Revisa el sistema de archivos simulado (carpeta y archivo con «completado»). ✅ e2e |
| 2. Mi primer programa | Pruebas en Python con entradas distintas a las del ejemplo. ✅ |
| 3. Comprender una red | Red con dos fallos (cable faltante; PC en otra subred sin puerta de enlace); se valida el ping y la carga web reales del simulador. ✅ unitaria |
| 4. Investigar un incidente | Registros sintéticos con ruido y un evento ajeno; 6 preguntas (texto, opción y selección múltiple). ✅ |
| 5. Corregir una aplicación insegura | Explicación del riesgo + 6 pruebas (usuarios legítimos, apóstrofo legítimo, cargas de prueba, uso de parámetros). ✅ e2e |
| 6. Evaluación integral | Alcance, clasificación hallazgo/falso positivo/fuera de alcance, severidad, remediación e informe descargable. ✅ |
| 7. Rastro en los registros | grep + conteo sobre /var/log/auth.log simulado. ✅ |

## 3. Pruebas ejecutadas (16-12-2026)

- `npm test` → **23 pruebas** de motores y contenido (Vitest) + **7 pruebas** de seguridad del servidor (node:test): todas correctas.
  - Soluciones: cada ejercicio de programación (lecciones, refuerzo y misiones 2 y 5) se ejecuta con el **mismo arnés de Python del navegador** sobre CPython local: la solución de referencia pasa todas sus pruebas y el código inicial falla al menos una. Se comprobó que la prueba detecta un error sembrado a propósito (un límite `<` en vez de `<=`). Requiere `python3`; si no está, esa prueba se omite.
  - Shell: navegación, permisos (/etc/shadow denegado), tuberías, variables, find, comillas.
  - Red: análisis de IP; la red de la Misión 3 falla y, tras corregirla, funciona.
  - Adaptativo: dominio, bloqueo por prerrequisitos, repaso espaciado. Progreso: importación validada (incluido intento con `__proto__`).
  - Contenido: 14 pasos en orden en cada lección, todos los `[[términos]]` existen, ids únicos, respuestas válidas, prerrequisitos existentes, cada CTF resoluble con el material.
  - Servidor: cabeceras de seguridad, 5 variantes de recorrido de rutas bloqueadas, byte nulo, JSON inválido, cuerpo > 64 KB (413), origen ajeno (403), métodos no permitidos, límite de 20 peticiones/minuto, modelo y *fallback* enviados, sin credenciales → 503.
- `npm run e2e` (Chromium real, servidor real con CSP) → **26/26** en escritorio (1366×860) y móvil (Pixel 7):
  - 43 rutas cargan sin errores de consola y sin desbordamiento horizontal.
  - La visualización de bucles avanza paso a paso; la evaluación de bucles se resuelve en el navegador (4/4 pruebas con Pyodide) y queda registrada en el progreso.
  - Misión 1 validada por el estado del sistema de archivos.
  - Python se ejecuta en el navegador; el código del estudiante **no** alcanza `fetch`, `XMLHttpRequest`, `WebSocket`, `importScripts`, el prototipo del ámbito global ni el DOM.
  - Un bucle infinito se detiene a los 6 s.
  - La corrección de la Misión 5 pasa 6/6 pruebas contra SQLite.
  - Sin credenciales, el tutor responde en modo preprogramado y lo indica.
  - Ninguna petición sale del servidor local.
- `tsc` estricto sin errores; `vite build` correcto.

Durante las pruebas se detectaron y corrigieron: (0) la fuente del código mostraba `>=` como `≥` (ligadura), lo que podía llevar a un principiante a escribir un carácter inválido en Python; se desactivaron las ligaduras en todo el código; (1) el código Python podía obtener `fetch` desde el prototipo del ámbito del worker; (2) un `null` de JavaScript rompía la ejecución sin pruebas; (3) el editor y las lecciones desbordaban el ancho en móvil; (4) el servidor cortaba la conexión en vez de responder 413.

## 4. No verificado / limitaciones conocidas

- **Tutor dinámico con la API real:** no se probó contra la API de Claude porque este entorno no tiene credenciales (y hacerlo genera costo). Se verificó con un cliente simulado que el servidor envía modelo, *fallback*, modo y contexto, y que transmite la respuesta. Primera prueba real: ejecuta `npm start` con credenciales y pregunta algo en «Profesor personal de IA».
- **Enlaces externos** (glosario y biblioteca): son dominios oficiales, pero no se comprobó automáticamente que cada URL responda (la red de este entorno está restringida).
- **Aislamiento de Python:** el límite real es el Web Worker (sin DOM, sin red, CSP `connect-src 'self'`) más el límite de tiempo. El bloqueo de importaciones en Python es una segunda capa, no un sandbox perfecto. No hay límite de memoria configurable: un programa que reserve demasiada memoria puede hacer fallar el worker (se reinicia al siguiente intento).
- **Terminal:** simulación educativa; no hay procesos reales, red, editores de pantalla completa ni todos los comandos/opciones de GNU.
- **Simulador de redes:** modelo simplificado (sin NAT, VLAN, tablas de enrutamiento complejas, retransmisiones).
- **Corrección de textos libres** (riesgo en Misión 5, remediación en Misión 6): por palabras clave; puede rechazar una respuesta correcta redactada de otra forma. La interfaz lo advierte.
- **CTF:** las respuestas se comparan por hash, pero están en el código descargado. Es un CTF de aprendizaje, no competitivo.
- **Progreso:** solo en el navegador (localStorage); sin cuentas ni sincronización entre dispositivos (usar exportar/importar).
- **Tiempo de estudio:** cuenta solo con la pestaña visible e interacción en los últimos 2 minutos; es una estimación.
- **Primera carga de Python:** ~10 MB servidos localmente; luego queda en caché del navegador.
- El paquete JS principal pesa ~1,1 MB (370 KB comprimido); falta dividirlo por rutas.

## 5. Pendiente (siguientes fases)

1. Completar lecciones de F2 (listas y diccionarios a fondo, errores y archivos, Bash, HTML/CSS/JS, C), F3 (DNS, DHCP, TCP/UDP, HTTP), F4 y F5 (XSS, CSRF, control de acceso, sesiones).
2. Lecciones de 14 pasos para F6, F7 y F8.
3. Laboratorios de los 10 proyectos planificados.
4. Laboratorios con aplicaciones deliberadamente vulnerables en contenedores locales (aislados, sin exposición a internet, credenciales ficticias y reinicio), si se decide incorporarlos.
5. Forense de disco y memoria.
6. División del paquete por rutas y prueba del tutor dinámico con credenciales reales.
