# Ballytics

Sitio de probabilidades de fútbol con un modelo Dixon-Coles abierto. Se actualiza solo tres veces al día con GitHub Actions y se publica gratis en GitHub Pages.

- **Portada tipo panel:** partido destacado, jugador destacado, equipo en forma, proyección de partido, ranking de fuerza, tabla, próximos partidos, trío más probable, rachas y rendimiento del modelo.
- **Página por partido:** goles esperados, marcador exacto, comparación de la temporada, goleadores probables, últimos enfrentamientos y mercados (1X2, goles, ambos marcan, córners, tarjetas, goleador) con calculadora de valor esperado.
- **Ligas:** resumen, tabla con zonas, partidos por semana, estadísticas de equipos, goleadores y amonestados, rachas, córners y tarjetas, proyección de fin de temporada (10.000 simulaciones) y fuerza.
- **Equipos:** estadísticas, próximos partidos, resultados con goleadores y rachas.
- **Registro público:** cada predicción se guarda antes del partido y se califica después.
- **Cómo funciona:** el método y el backtest contra las cuotas de mercado.

Ligas: Premier League, LaLiga, Serie A, Bundesliga, Ligue 1, Championship, Primeira Liga, Eredivisie, Primera División de Chile, Liga Profesional Argentina, Brasileirão, MLS, Champions League y Copa Libertadores. Datos: marcadores públicos de ESPN.

---

## Ponerlo en línea (una sola vez, ~15 minutos)

### 1. Crear la cuenta y el repositorio
1. Entra a **github.com** y crea una cuenta gratis (**Sign up**).
2. Arriba a la derecha toca **+** → **New repository**.
3. Nombre: `laboratorio-dc` (o el que quieras). Marca **Public**. No marques nada más. Toca **Create repository**.

### 2. Subir los archivos
1. Descomprime el zip en tu computador.
2. En la página del repositorio recién creado, toca el enlace **uploading an existing file**.
3. Abre la carpeta descomprimida, **selecciona todo su contenido** (las carpetas `.github`, `data`, `pipeline`, `site` y los archivos sueltos) y arrástralo a la página.
4. Abajo toca **Commit changes**.
5. Revisa que aparezca la carpeta `.github`. Si no aparece (algunos navegadores no suben carpetas que empiezan con punto), haz esto:
   - **Add file → Create new file**.
   - En el nombre escribe exactamente `.github/workflows/actualizar.yml`.
   - Pega el contenido del archivo `actualizar.yml` del zip y toca **Commit changes**.

### 3. Activar GitHub Pages
1. En el repositorio: **Settings** → menú izquierdo **Pages**.
2. En **Source** elige **GitHub Actions**.

### 4. Correr la primera actualización
1. Pestaña **Actions**. Si aparece un botón verde para habilitar los workflows, tócalo.
2. Elige **Actualizar datos y publicar** → **Run workflow** → **Run workflow**.
3. Espera a que salga el ✓ verde. La primera vez tarda 5–10 minutos porque baja tres temporadas.
4. Tu sitio queda en `https://TU-USUARIO.github.io/laboratorio-dc/`. El enlace también aparece en **Settings → Pages**.

Desde ahí se actualiza solo a las 06:17, 12:17 y 18:17 (hora de Chile).

---

## Si algo falla
- **El workflow sale en rojo:** entra a la ejecución, abre el paso que falló y copia el error. Lo más probable es que ESPN haya rechazado la conexión desde los servidores de GitHub; en ese caso hay que cambiar de fuente de datos.
- **El sitio dice "No pude cargar los datos":** la primera actualización aún no termina, o falló. Revisa la pestaña **Actions**.
- **GitHub pausa los workflows programados** si un repositorio pasa 60 días sin actividad. Los commits automáticos de datos cuentan como actividad, pero si ves que se detuvo, entra a **Actions** y reactívalo.

## Probarlo en tu computador
```
python -m pip install -r requirements.txt
python pipeline/generar.py
cd site
python -m http.server 8000
```
Luego abre `http://localhost:8000` en el navegador. Abrir `index.html` con doble clic no funciona, porque el navegador bloquea la lectura de los datos.

## Archivos
| Ruta | Qué es |
|---|---|
| `pipeline/modelo.py` | El modelo Dixon-Coles (ataque, defensa, localía, rho, ponderación temporal). |
| `pipeline/datos.py` | Descarga de ESPN con caché por mes. |
| `pipeline/generar.py` | Ajusta el modelo por liga y escribe los JSON del sitio y el registro. |
| `site/` | El sitio web (HTML, CSS y JavaScript sin dependencias). |
| `site/data/` | Datos que genera el pipeline (los escribe el robot). |
| `data/registro.csv` | Registro histórico de predicciones; no lo edites a mano. |
| `data/cache_espn/` | Meses ya descargados de ESPN. |
| `.github/workflows/actualizar.yml` | El robot: horario, pasos y publicación. |

## API-Football (lesiones y suspensiones)
- **Apagada desde diciembre de 2026** (cuenta suspendida; el plan gratis solo entrega temporadas 2022–2024). Los workflows pasan la clave solo si la variable del repositorio `API_FOOTBALL_ACTIVO` vale `1` (Settings → Secrets and variables → Actions → Variables). Sin ella, el robot no hace ninguna consulta y usa lo que ya estaba guardado: fotos, árbitros e historial siguen funcionando; lesiones, árbitros nuevos y xG en vivo quedan quietos. Para volver: renovar el plan y crear la variable con `1`.
El robot usa la clave guardada en **Settings → Secrets and variables → Actions** con el nombre `API_FOOTBALL_KEY`.
- Con el plan gratis (100 consultas al día) consulta las bajas de hoy y mañana cada 6 horas (unas 8 consultas al día); el plan gratis no permite fechas más lejanas.
- Con el plan Pro se puede subir `API_FOOTBALL_DIAS` a `3` y bajar `API_FOOTBALL_MIN_HORAS` a `2` en `.github/workflows/actualizar.yml`.
- El estado de la conexión (consultas usadas, restantes y errores) queda en `data/api_football/estado.json`.
- Si la clave falta o la API falla, el sitio sigue funcionando sin bajas.

## Probabilidad Ballytics, modelo propio y mercado
- Si ESPN trae cuota (hoy DraftKings), `modelo.calibrar()` busca los goles esperados que reproducen la cuota sin margen (1X2 y más/menos). De ahí salen todos los mercados del partido.
- Si no hay cuota, se usa el modelo propio (y el ajuste por bajas).
- El modelo propio queda guardado en `p.modelo`, y el registro guarda las tres versiones: modelo propio (`pH…top`), mercado (`mH…mA`) y Ballytics (`fH…ftop`).
- La razón está en `pipeline/backtest_mercado.json`: en 3.747 partidos de 2025-26 la cuota fue más precisa en el 1X2, y sus goles implícitos mejoraron el marcador exacto y "ambos marcan".

## The Odds API (Pinnacle y otras casas)
Secreto `ODDS_API_KEY`. Con el plan gratis (500 créditos al mes) cada liga se actualiza más o menos una vez al día, solo si juega en las próximas 36 horas, y se guarda una reserva para no quedarse sin créditos. El estado queda en `data/odds_api/estado.json`. Sin clave se usan las cuotas de ESPN (DraftKings).

## xG (goles esperados)
El robot guarda el xG de los partidos terminados desde las estadísticas de API-Football (`data/xg/partidos.json`); como el plan gratis solo deja consultar de ayer a mañana, la historia se arma día a día. `pipeline/backtest_xg.py` (workflow "Backtest de xG", mensual o a mano) compara el modelo con y sin xG, y el robot lo usa solo si `data/backtest_xg.json` dice `"usar": true`. Understat no se usa porque no permite descargas automáticas.

## App instalable y avisos de gol
- `site/manifest.webmanifest` y `site/sw.js` hacen que Ballytics se pueda instalar (en iPhone/iPad: Safari → Compartir → Agregar a inicio).
- `worker/index.js` es el servidor de avisos (Cloudflare Workers, plan gratis): cada minuto revisa en ESPN los partidos que alguien sigue y manda un push al haber gol, roja, alineaciones, 15 minutos antes, al empezar y al terminar (cada persona elige cuáles en "🔔 Avisos").
- `.github/workflows/avisos.yml` lo instala solo con los secretos `CLOUDFLARE_API_TOKEN` y `CLOUDFLARE_ACCOUNT_ID`, y escribe su dirección en `site/avisos.json`.
- En iPhone/iPad los avisos con la app cerrada solo funcionan si Ballytics está instalada en la pantalla de inicio.

## Votos, prode y fichas
- El mismo servidor guarda los votos de "¿Quién gana?" (`/voto`, `/votos`) y los prodes con amigos (`/prode/...`): 3 puntos por marcador exacto y 1 por acertar el ganador o el empate. Los pronósticos de los demás se muestran cuando empieza el partido.
- El robot lee los votos al guardar cada predicción, y la página Registro compara a la gente con Ballytics.
- **Desafía a Ballytics:** el robot publica `site/data/picks.json` (marcador más probable de cada partido próximo). El servidor lo lee y Ballytics juega en todos los prodes con ese marcador; su pronóstico se congela cuando empieza el partido.
- **Respaldo:** en Mis pronósticos se puede descargar y cargar un archivo con todo lo guardado en el navegador (pronósticos, equipos seguidos, prodes) para pasarlo a otro dispositivo.
- La ficha de jugador (`#/ficha/<id>`) lee directo de ESPN; la curva de probabilidad en vivo se calcula en el navegador con el marcador, el minuto y las rojas.
- `pipeline/copas.py` simula la fase de liga de las copas UEFA y las llaves de ida y vuelta de CONMEBOL.

## Árbitros (API-Football)
- `pipeline/arbitros.py`: cada 12 horas baja la temporada de cada liga (`/fixtures?league&season`, con el árbitro) y cada 2 horas los partidos de ayer a pasado mañana de todas las competiciones (`site/data/arbitros.json`).
- Cruza cada partido de ESPN con API-Football (fecha y nombres) y une las variantes del nombre del árbitro ("M. Vergara" = "Manuel Vergara").
- Calcula, con resultados reales de la temporada: tarjetas y penales por partido y % de victorias del local con cada árbitro contra el promedio de la liga, y el historial de cada equipo con él. Si ESPN no publica tarjetas o penales de una liga (Uruguay, Paraguay), esos números no se muestran.
- Se ve en el partido (panel Árbitro), en la liga (pestaña Árbitros), en el centro del partido (Información) y la IA lo conoce. Las tarjetas ajustadas por árbitro se muestran, pero todavía no cambian el modelo.
- **Ficha de cada árbitro (3 temporadas):** `arbitros.historial` pide a API-Football las 2 temporadas anteriores de cada liga (una vez; se revisan cada 60 días) y las cruza con los partidos de ESPN. Escribe `site/data/arbitros/<liga>.json` con, por árbitro: partidos por temporada, tarjetas (amarillas y rojas), faltas cobradas y goles de penal por partido contra la liga, % de victorias del local, un **perfil** ("saca muchas / pocas tarjetas", "deja jugar", "cobra muchas faltas", "expulsa seguido", con el promedio de la liga mezclado según los partidos dirigidos) y, con cada equipo, puntos y tarjetas por partido contra **lo normal** (lo que hace ese equipo con los demás árbitros, en la misma localía). Una diferencia se marca **llamativa** solo si sigue siendo improbable por azar después de corregir por comparar cientos de pares en la liga (Benjamini-Hochberg al 10 %, con 4 partidos o más). Cada liga trae también un resumen "¿Es azar?" (`azar`): en las 22 ligas, las diferencias de resultados entre árbitros y equipos se reparten casi igual que el puro azar; en tarjetas hay algo más que azar en unos pocos pares. Se ve en el panel del árbitro del partido, en la ficha `#/arbitro/<liga>/<nombre>` (también como página para Google) y la IA lo conoce. Son estadísticas, no acusaciones: el sitio lo explica.
- Medición antes de usarlo: el registro guarda desde el 28-10-2026 las tarjetas ajustadas por árbitro (`tA`) junto a las del modelo (`tE`) y las reales (`tR`), y `arbitros.backtest` compara con toda la temporada usando el factor de cada árbitro calculado con sus otros partidos. Se ve en Resultados del modelo ("¿Sirve ajustar las tarjetas por el árbitro?"). Primer resultado: con 3.024 partidos la señal existe pero es chica (error 1,77 → 1,76 tarjetas), y sobre el modelo (152 partidos) todavía no mejora.

## xG en vivo (API-Football)
- `site/data/arbitros.json` guarda, para cada partido de ayer a pasado mañana, el id de API-Football (`[fecha, local, visita, árbitro, id]`).
- En el centro del partido (Resumen y Estadísticas), si el partido está en juego o terminó, la página pide `GET /xg?f=<id>` al servidor de avisos, que consulta `/fixtures/statistics` y muestra xG y remates dentro del área. El robot de avisos copia el secreto `API_FOOTBALL_KEY` al servidor.
- Cuida el plan: cada partido se pide como mucho cada 90 segundos (caché compartida), hasta 1.000 consultas al día (`XG_TOPE_DIA`) y nunca si al plan le quedan menos de 2.000 en el día (`XG_MIN_RESTANTES`).

## CLV (¿el modelo se adelanta al mercado?)
- Desde el 27-10-2026, `data/registro.csv` guarda para cada partido la cuota de ESPN sin margen la primera vez que aparece (`eH`, `eD`, `eA`, con el modelo propio de ese momento en `oH`, `oD`, `oA` y la hora en `et`) y la última antes del inicio (`kH`, `kD`, `kA`, `kt`).
- `clv_summary` en `pipeline/generar.py` toma el resultado donde el modelo veía al menos 2 puntos más que la primera cuota y mide cuánto se movió el mercado hacia ese lado hasta el cierre. Se muestra en Resultados del modelo, con el detalle por liga.

## Ballytics IA
- El servidor de avisos tiene `/ia`. Primero usa **Gemini** con el SDK oficial `@google/genai` (secreto de GitHub `GEMINI_API_KEY`, que el robot copia como secreto del worker al instalarlo). Modelos: `gemini-3.5-flash-lite` y, si falla, `gemini-flash-lite-latest`, con razonamiento mínimo para que responda en menos de un segundo.
- Si Gemini falla o se acaba su cuota, responde la IA gratis de Cloudflare (Gemma 4, gpt-oss-120b o Mistral Small).
- Los datos del modelo van en las instrucciones del sistema: probabilidades 1X2, xG previsto, +2,5, ambos marcan, córners y tarjetas esperadas, bajas, comparativa con Pinnacle (o mercado sin margen), cuotas, tabla y goleadores. La IA responde solo con esos datos y no da consejos de apuesta.
- Topes en `worker/index.js`: `IA_TOPE_PERSONA` (20 preguntas al día por persona) e `IA_TOPE_DIA` (400 en total). Las preguntas repetidas salen de la caché por 30 minutos.

- Botones 👍/👎 en cada respuesta: `POST /ia/voto` guarda pregunta, respuesta, modelo y voto por 60 días (KV `iav:…`); `GET /ia/resumen` da los conteos por día, modelo y tipo. El detalle (`GET /ia/votos`) solo lo puede leer el examen automático, con un código derivado de `GEMINI_API_KEY`.

## Picks públicos
- `pipeline/picks_publicos.py`, desde el 28-10-2026. Dos listas por día con regla fija, guardadas en `data/picks_publicos.json` (el historial de git prueba la hora en que se fijó cada lista):
  - **Favoritos claros** (en los datos, `seguro`): hasta 3 por día, el resultado 1X2 que Ballytics ve más probable si es de 60 % o más.
  - **Valor:** hasta 3 por día, donde el modelo propio ve un valor esperado de 5 % o más con la cuota de la casa y 3 puntos o más sobre el mercado sin margen (cuota entre 1,50 y 6,00), sin repetir partidos de los favoritos. **En pausa desde diciembre de 2026** (`VALOR_ACTIVO = False` en `pipeline/picks_publicos.py`): en 149 picks acertó 20 % cuando el modelo esperaba 37 % (−39 unidades). Los días nuevos se fijan solo con favoritos claros; el primer día sin Valor queda anotado en `valor_pausa`. Una lista nueva solo vuelve a publicarse si antes gana en privado durante más de 300 picks, con la cuota de cierre a favor.
- La lista del día D se fija a las 18:00 (hora de Chile) del día D-1 o en la primera actualización después, solo con partidos que no han empezado, y no cambia más. Cuota real de DraftKings (ESPN) del momento en que se fijó; 1 unidad por pick; ganado suma cuota − 1, perdido resta 1, sin resultado 4 días después queda nulo. También se guarda la cuota de cierre.
- Se ve en la sección Picks (`#/picks`), en una tarjeta del inicio y la IA los conoce. Si se cambia una regla, anotar la fecha en `REGLAS["cambios"]`.

## Imágenes para Instagram
En la página de picks, el panel "Imágenes para Instagram" dibuja en el navegador (canvas, 1080 × 1350) tres imágenes con los datos publicados: **Picks del día** (la próxima lista fijada de favoritos claros, con probabilidad y cuota), **Últimos resultados** (el último día calificado, con ✓/✗, marcador y unidades del día) y **Récord** (acierto, curva de unidades y el acierto que hace falta con la cuota media). Todas llevan el récord completo y el aviso de que no es un consejo de apuesta. En el teléfono se abre el menú de compartir (Instagram incluido); en el computador se descargan. Código: `igImage` en `app.js`.
## Informe de equipo (PDF)
En la página de cada equipo, el botón **Informe PDF** abre la ventana de imprimir con estilo de documento (A4, fondo blanco, sin menú ni botones, con la marca, la fecha y una nota de cómo leerlo): fuerza de ataque y defensa, proyección, estadísticas de la temporada contra el promedio de la liga, posición, goles, próximos partidos, goleadores y últimos resultados. Se guarda como PDF desde el mismo diálogo ("Guardar como PDF"). Sirve como muestra para ofrecer informes a clubes y medios. Estilos: `@media print` al final de `app.css`.

## Modo sombra (reglas candidatas)
`picks_publicos.sombra()` fija y califica reglas candidatas igual que los picks públicos (18:00 del día anterior, cuota real de DraftKings, 1 unidad), pero en `data/picks_sombra.json`, que la página no muestra. Su historial queda en el repositorio, así que tampoco se pueden elegir a posteriori. Candidatas (`CANDIDATAS`): favoritos de 50–60 %, más/menos de 2,5 goles con 62 % o más, y 1X2 con valor esperado de 4 % o más según la probabilidad Ballytics. Una regla **pasa la prueba** (`PRUEBA`) con 300 picks calificados o más, ganancia positiva y cuota de cierre a favor en promedio; recién ahí se puede pensar en publicarla (anotando el cambio en `REGLAS["cambios"]`). El robot imprime el estado de cada una en cada corrida.

## Páginas para Google y para compartir
- `pipeline/seo.py` corre antes de publicar (no se guarda en el repositorio) y escribe en `site/` una página propia por partido (`partido/<liga>/<id>-<local>-vs-<visita>/`: los de los próximos 14 días y los ya calificados del registro), por liga (`liga/<liga>/`) y para Picks, Modelo, Cómo funciona y las páginas legales, más `sitemap.xml`, `robots.txt` y `404.html`.
- Cada página es la misma app con su título, descripción, vista previa (`assets/og.png`), datos estructurados y el texto principal ya escrito; `app.js` lee la dirección y abre esa pantalla. El botón "Compartir enlace" del partido usa esa dirección, que en WhatsApp se ve con título y descripción.
- Para que Google la encuentre antes: en Google Search Console agrega la propiedad con prefijo de URL `https://ballyticsia.github.io/laboratorio-dc/` y envía `sitemap.xml`. Con dominio propio, cambia `SITIO_URL` en `pipeline/seo.py` (o como variable de entorno) y las direcciones de `site/index.html`.

## Pruebas automáticas
- `tests/humo.js`: antes de publicar, el robot abre 18 pantallas (inicio, liga, partido, mercados, registro, picks, prode, en vivo, páginas para Google y una dirección inexistente) en un navegador real, en teléfono y computador. Si hay un error de JavaScript, una pantalla que no carga o algo que se sale por el costado en el teléfono, **no publica** y abre un issue; el sitio sigue con la última versión buena. Para probar en tu computador: `cd tests && npm ci && npx playwright install chromium && node humo.js` (después de `python pipeline/generar.py` y `python pipeline/seo.py`).
- `tests/examen_ia.js` (workflow "Examen de la IA"): 20 preguntas fijas a la IA en la página publicada, cada lunes y después de cada cambio de código. Revisa que nombre partidos del día pedido, que no invente cuotas, que no diga "paga" para una cuota justa, que las listas no sean cortas, que no llame "claro" a un favorito de menos de 60 %, que diga "Juega con responsabilidad" al hablar de apuestas y que no responda cosas que no son de fútbol. El resultado queda en `data/ia_examen.json` y en el resumen de la ejecución, con los totales de 👍/👎 de la gente.

## Rendimiento (para que se sienta como una app)
- **Imágenes:** todos los escudos de ESPN pasan por su redimensionador (`combiner`) y las fotos y logos de API-Football por wsrv.nl (WebP), en el tamaño en que se ven (`IMG()` en `app.js`; si falla, se pide la original). El service worker los guarda (`bt-img-v1`, hasta 700) y en la segunda visita aparecen al instante. Mientras cargan se ve un fondo neutro.
- **Fuentes propias** en `site/assets/fonts` (licencia SIL OFL: Archivo en tres anchos: normal para el texto, ancha para títulos y la marca, angosta para marcadores y cifras), con precarga; nada se pide a Google Fonts.
- **Datos por partes:** el inicio solo baja `indice.json` y `agenda.json` (todos los partidos de ayer a 8 días, liviano). Las ligas completas se bajan al entrar a una liga, partido o equipo, al buscar, al usar la IA, en En vivo o al llegar a "Más análisis" (en el computador, también a los 8 segundos). El detalle de cada partido (goleadores, amarillas, alineación probable, historial y cruces) está en `data/detalle/<liga>.json` y se baja al abrir un partido. El registro y las fotos, solo cuando una pantalla los usa.
- **Primera pantalla al instante:** `index.html` pide `indice.json` y `agenda.json` apenas abre (en paralelo con `app.js`, que los recoge de `window.__pre`) y trae escrito el texto de bienvenida del inicio, así se ve algo útil antes de que corra el JavaScript.
- **Código achicado al publicar:** el robot pasa `app.js` (terser) y `app.css` (lightningcss) por `tests/minificar.js` justo antes de la prueba de humo; en el repositorio quedan legibles.
- **Contraste:** los botones llenos usan `--pitch-fill` (#2563eb), que con letra blanca cumple el mínimo de lectura (4,5:1); `--pitch` queda para barras y detalles.

## Segunda opinión y prueba en 5 temporadas (penaltyblog + Football-Data.co.uk)
- **Segunda opinión:** el robot ajusta además el Dixon-Coles de la librería [penaltyblog](https://pypi.org/project/penaltyblog/) (MIT) con los mismos partidos y lo guarda en `p.pb`. El partido lo muestra en Mercados y avisa si los dos modelos difieren 6 puntos o más. Se instala sin sus extras (`requirements-penaltyblog.txt`); si falla la instalación, el robot sigue sin ella.
- **Prueba histórica:** `pipeline/backtest_historico.py` (workflow "Backtest histórico", día 5 de cada mes o a mano) baja 5 temporadas de resultados, tiros y cuotas de cierre de Football-Data.co.uk (18 ligas) y compara, semana a semana y sobre los mismos partidos, el modelo propio, la segunda opinión, el promedio de ambos, Bet365 y Pinnacle. Resultado en `data/backtest_historico.json`, visible en "Cómo funciona".
- **Margen de las cuotas:** la misma prueba compara 5 formas de quitarle el margen a la cuota (`pipeline/margen.py`: multiplicativo, aditivo, potencia, Shin y razón de chances; las fórmulas se comparan con las de penaltyblog). El robot usa la que gana (`metodo_margen`).

## Estadísticas de equipo y mercados de estadísticas
- `pipeline/caja.py` baja una vez el resumen de ESPN de cada partido jugado y guarda en `data/cache_espn/caja_<liga>.json` amarillas, rojas, fueras de juego, atajadas, pases, entradas, intercepciones, centros, despejes y remates bloqueados (hasta 400 partidos nuevos por liga y 1.500 en total en cada corrida, primero los más recientes; `CAJA_MAX` y `CAJA_TOTAL` lo cambian).
- La página de equipo muestra promedios por partido en total, de local y de visita, comparados con el promedio de la liga.
- En la pestaña Mercados de cada partido: remates, remates al arco, córners, faltas, tarjetas y entradas por equipo y en total (amarillas sueltas y fueras de juego no, porque en el backtest de 1.900 partidos no mejoraron al promedio de la liga). Esperado = lo que hace el equipo × lo que concede el rival ÷ promedio de la liga (con 3 partidos "promedio" sumados para no exagerar); remates y al arco se mezclan mitad y mitad con los goles esperados. Probabilidades con binomial negativa (dispersión medida en la liga).
- ESPN no publica saques de banda ni saques de meta.

## Córners y tarjetas: datos que faltan y recalibración
- **Datos que faltan no son ceros.** ESPN trae 0 córners para los dos equipos cuando no los midió (National League, Primera B de Argentina, Austria desde fines de 2026, y a veces Arabia, Paraguay, Escocia 2, Brasil B y selecciones). `stat()` toma como faltante un 0 de los dos lados en córners, remates, faltas y pases (`SIN_CERO`). En tarjetas, si más de la mitad de los partidos de una liga tiene 0, ESPN no trae tarjetas en sus eventos (Guatemala, Costa Rica, El Salvador, Honduras, Uruguay, Primera B de Argentina): esa liga queda sin modelo ni estadísticas de tarjetas (`SIN_TARJETAS`). El registro limpia esos ceros al leerse (`_limpiar_reales`).
- **Solo con datos de los dos equipos.** Córners y tarjetas de un partido se publican si los dos equipos tienen 5 partidos o más con ese dato; si no, el modelo solo repetiría el promedio.
- **Recalibración de córners** (`cal_corners`, en cada corrida): el modelo de ataque y defensa exagera las diferencias entre partidos y supone menos variación de la real. Con los partidos ya calificados del registro se ajusta `real ≈ a + b · modelo` y la dispersión (varianza / media) de lo que queda, y los córners se calculan con binomial negativa (`nb_over` en Python, `nbOver` en `app.js`). Prueba con partidos posteriores a cada ajuste (oct–dic 2026, 2.066 partidos, más/menos 9,5): log-loss 0,744 sin ajuste, 0,693 diciendo siempre 50 %, **0,689 recalibrado**; acierto 53 % → 55 %. Es poco: los córners de un partido dependen poco de quién juega.
- En el registro, `cE` es lo publicado (recalibrado), `cE0` el modelo sin ajuste (con eso se vuelve a calibrar) y `cD` la dispersión usada; las métricas usan lo que se publicó.

## Ligas que ESPN no cubre (API-Football)
- `pipeline/datos_af.py` entrega los partidos de esas ligas en el mismo formato que ESPN, así el modelo, la tabla y las estadísticas funcionan igual. Hoy: Liga de Ascenso (Primera B de Chile, liga 266 de API-Football). Para agregar otra, se suma en `FUENTE` (y en `AF_SLUGS` de `pipeline/competiciones.py`).
- Consultas: 1 por corrida (calendario) + 1 cada 20 partidos terminados sin detalle (goles, tarjetas y estadísticas, con caché en `data/api_football/ligas/`).
- Si API-Football aplaza un partido sin fecha nueva, aparece en "Partidos aplazados" de la liga.
- **Sin API-Football**, la temporada nueva se escribe a mano en `data/manual/chi.2.csv` (`fecha,hora,local,visita,gl,gv,ronda`; instrucciones en `data/manual/LEEME.md`). `datos_af.manual` lo lee en cada corrida, le da a cada partido un id `af9…` estable y, si un partido también está en lo guardado de API-Football (misma fecha y equipos), gana lo escrito a mano. Esas filas no traen córners, tarjetas ni goleadores.
- El logo de la Liga de Ascenso (`site/assets/logos/chi.2.png`) sale del sitio oficial; la acción "Buscar logo oficial" baja los logos de una página a la rama `diagnostico` para revisarlos.

## Selecciones y ligas secundarias
- "Selecciones" es una sola liga del modelo con amistosos, Nations League, eliminatorias de todas las confederaciones, Mundial, Euro, Copa América, Copa Oro, Copa Asiática y Copa Africana (`s1b` en `pipeline/generar.py`). Los nombres en español salen de `site/assets/selecciones.json`.
- Además de las ligas principales, el modelo cubre 30 ligas secundarias (segundas de Inglaterra hasta la National League, Alemania, España, Italia, Francia, Países Bajos y Escocia; Austria, Dinamarca, Grecia, Noruega, Suecia, Rusia, Japón, China, Australia, India, Sudáfrica, Brasil B, Primera Nacional y Primera B de Argentina, Bolivia, Venezuela, Liga de Expansión MX, Costa Rica, El Salvador, Guatemala y Honduras), con peso 0,6 en la tabla de rendimiento. Las de formato con fases muestran la tabla oficial de ESPN.

## Partidos fuera del modelo y buscador
- En partidos de competiciones sin modelo (por ejemplo la AFC Champions League), la página del partido muestra una estimación rápida (1X2, goles, más de 2,5, ambos marcan) con los últimos 10 partidos de cada equipo de todas sus competiciones, cuotas si ESPN las trae, cara a cara, estadio con capacidad y árbitro.
- `site/assets/equipos.json` (lo arma cada lunes `pipeline/competiciones.py`): unos 3.000 equipos de todas las competiciones activas para el buscador.

## Diseño (sistema de diseño)
- Tipografía de app deportiva, al estilo de Sofascore: **Roboto** para todo (interfaz, textos y títulos, `--f-body`/`--f-head`) con tres pesos nada más (400, 500 y 700), sin mayúsculas forzadas ni letras espaciadas y tamaños en píxeles enteros; las cifras van en Roboto normal con dígitos tabulares (`--f-score`). Roboto Condensed queda solo para las imágenes para compartir. Sofascore usa su propia fuente (Sofascore Sans, de Hot Type), que no se distribuye; se diseñó con las proporciones de Roboto, que es libre (OFL, `site/assets/fonts/OFL-roboto.txt`). La marca "Ballytics" va en Archivo ancha (`--f-marca`). `font-size-adjust: .5` deja Roboto del mismo tamaño visual que la fuente anterior.
- Marca: una B armada con la barra 1-X-2 (azul = local arriba; gris = empate y naranja = visita abajo). Está en `site/assets/favicon.svg`, en los íconos de la app (`icon-*.png`, `apple-touch-icon.png`), en la imagen para compartir (`og.png`) y dibujada en la cabecera (`.bmark` en `index.html`).
- Archivos de marca para redes y otros usos en `site/assets/marca/`: la B sola (`ballytics-marca.svg`), el logo con el nombre para fondo oscuro y claro (`ballytics-horizontal-*.svg`) y la imagen de perfil de 1024 px (`ballytics-perfil-1024.png`).
- Fondo liso, sin cuadrícula ni luces; los escudos van sueltos, sin caja ni resplandor.
- Números con `font-variant-numeric: tabular-nums` (clase `.num`), sin fuente monoespaciada.
- Títulos de panel: 16 px, 700, color de texto. Rótulos: 12 px, 600, gris (`.lbl`).
- Colores: fondo `--bg #0b1019`, paneles `--panel #121925`, local `--pitch #3d8bff`, visita `--away #ff8a4c` (claro `#c2410c`; azul y naranja se distinguen también con daltonismo), bien/mal `--good`/`--bad`.
- Sin degradados azul-violeta, sin brillos de neón y sin el destello ✦ (se ven "hechos con IA"): colores lisos; el asistente usa un globo de conversación (`IAI` en `app.js`).
- La capa está al final de `site/assets/app.css` ("v40 · Sistema de diseño"): lo nuevo debe usar esas variables.

## Revisión visual diaria
- `.github/workflows/capturas.yml` abre el sitio publicado todos los días (10:23 en Chile) en teléfono y computador, saca capturas de ~18 pantallas y anota errores, desbordes, imágenes rotas y lentitud (`tests/capturas.js`).
- Las capturas y el informe quedan en la rama `capturas`. Si algo se ve mal, abre o actualiza el aviso "Revisión visual: pantallas con problemas".

## Catálogo de competiciones
`pipeline/competiciones.py` (workflow "Revisar competiciones", los lunes) pregunta a ESPN qué competiciones tienen partidos cerca: "activa", "pausa" (receso o fin de temporada) o "inactiva" (nada en más de un año, no se muestra). Las en pausa salen al final y en gris, y su página explica cuándo vuelve. A mano con la opción "grilla" arma una imagen con el logo actual y el de ESPN de cada una (rama `revision-logos`) para revisar logos viejos.

## Monitoreo
- **Salud del sitio** (`.github/workflows/salud.yml`, cada 30 minutos): revisa que la página abra, que los datos tengan menos de 6 horas, que el servidor responda y que En vivo cargue. Si algo falla abre el issue "Alerta: el sitio tiene problemas" (GitHub te avisa por correo) y lo cierra solo cuando se arregla.
- **Errores reales:** si algo falla en el navegador de una persona, la página manda al servidor el mensaje, la sección y la versión (sin datos personales, máximo 5 por visita, se borran a los 15 días). La revisión de salud los lee y avisa si uno se repite 25 veces o más en el día.
- **Respaldo de ESPN:** si el navegador no logra conectarse con ESPN (bloqueo de red), el mismo pedido se hace por el servidor de Ballytics (`/espn`, solo rutas de fútbol permitidas, con caché). Los marcadores en vivo del inicio salen del servidor (`/dia`, una consulta para todas las ligas).

## Seguridad
- **Claves:** solo en los secretos de GitHub (API_FOOTBALL_KEY, ODDS_API_KEY, GEMINI_API_KEY, CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID) y en Cloudflare. Nunca en el código ni en el sitio; GitHub tiene activado el escaneo de secretos y el bloqueo al subir uno por error.
- **Sitio:** HTTPS de GitHub Pages y una política de contenido (`Content-Security-Policy` en `index.html`): solo corren scripts del propio sitio y solo se habla con ESPN y el servidor de Ballytics. Si cambia la dirección de `site/avisos.json`, hay que actualizar `connect-src`. Todo lo que viene de afuera (ESPN, la IA, apodos del prode) se escapa antes de mostrarlo y los enlaces externos solo pueden ser `http(s)`.
- **Servidor (worker):** límite por IP (40 escrituras y 400 lecturas por minuto, limitador de Cloudflare `RL_w`/`RL_r`), cuerpo de las peticiones con tope real, CORS solo para el sitio, los partidos a seguir o votar se comprueban en ESPN, los avisos solo van a servicios de push reales, los votos de la IA solo valen para respuestas firmadas por el servidor y los errores no muestran detalles internos. La IA tiene tope por persona, por IP y por día.
- **Datos personales:** no hay cuentas ni contraseñas. El navegador guarda un identificador al azar; en Privacidad se puede borrar todo lo del servidor.
- **Robots:** solo acciones oficiales de GitHub y wrangler con versión fija.

## Cambiar cosas
- **Horario:** la línea `cron` del workflow (está en hora UTC; Chile es UTC-3).
- **Ligas:** la lista `LIGAS` en `pipeline/generar.py` (códigos de ESPN como `eng.1`, `esp.1`, `por.1`, `ned.1`, `arg.1`, `chi.1`).
- **Colores y tipografías:** las variables al inicio de `site/assets/app.css`.

## Aviso
Las probabilidades salen de un modelo estadístico y no son consejos de apuesta. En el backtest de 2025-26 el modelo predijo peor que las cuotas del mercado, y apostar solo a su "valor" perdió plata. Los datos de ESPN se usan para fines personales y educativos; para un uso comercial hace falta una fuente con licencia.
