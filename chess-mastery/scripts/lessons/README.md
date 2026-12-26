# Revisión de las lecciones con Stockfish

Las pruebas (`tests/curriculum.test.ts`) comprueban que cada posición y cada jugada son legales.
Esta revisión va más allá: usa Stockfish para confirmar que la solución de cada ejercicio es
la mejor jugada, que no hay otra igual de buena que el ejercicio rechazaría y que cada respuesta
del rival en la línea es su mejor defensa.

Requisitos: Python 3 con `python-chess` y Stockfish instalado en `/usr/games/stockfish`.

```bash
npx esbuild scripts/lessons/dump_exercises.ts --bundle --platform=node --outfile=/tmp/dump.cjs
node /tmp/dump.cjs 'n3-'            # filtro opcional por id de lección (expresión regular)
node /tmp/dump.cjs | python3 scripts/lessons/check_lessons.py 1500000   # nodos por posición
```

Cada línea dice `OK`, `MAL` (el ejercicio tiene un problema) o `AVISO` (una demostración muestra
una jugada que no es la mejor; a veces es a propósito, para enseñar qué pasa si el rival se equivoca).
Una jugada ilegal en una solución, una línea o una demostración aparece como `MAL … jugada ilegal`
y la revisión sigue con los demás ejercicios.
