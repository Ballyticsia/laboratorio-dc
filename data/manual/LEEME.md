# Partidos escritos a mano

Desde diciembre de 2026 Ballytics no tiene API-Football (la cuenta quedó suspendida y el plan gratis
solo entrega temporadas viejas). Para que la **Liga de Ascenso 2027** siga con tabla, modelo y
probabilidades, los partidos se escriben a mano en `chi.2.csv`. El robot lo lee en cada actualización.

## Cómo se llena (5 minutos por fecha)

1. Cuando la ANFP publique el fixture, agrega **todos los partidos** de una vez, con `gl` y `gv` vacíos.
   Así el sitio muestra los próximos partidos y sus probabilidades.
2. Después de cada fecha, escribe los goles en `gl` (local) y `gv` (visita).
3. Guarda el archivo en GitHub (lápiz ✏️ → "Commit changes"). En la próxima actualización ya aparece.

```
fecha,hora,local,visita,gl,gv,ronda
2027-02-14,18:00,Deportes Antofagasta,Rangers,2,1,Fecha 1
2027-02-21,20:30,Cobreloa,San Luis,,,Fecha 2
```

- `fecha`: AAAA-MM-DD. `hora`: hora de Chile (si no la sabes, déjala vacía y se usa 15:00).
- Si un partido se aplaza, cambia la fecha y la hora en la misma fila.
- Si te equivocas en un resultado, corrígelo en la misma fila: gana lo último que guardaste.

## Nombres de los equipos

Escríbelos igual que en la temporada 2026 (con tildes), así el escudo y el historial calzan:

Cobreloa · Curicó Unido · Deportes Antofagasta · Deportes Copiapó · Deportes Iquique ·
Deportes Puerto Montt · Deportes Recoleta · Deportes Santa Cruz · Deportes Temuco · Magallanes ·
Rangers · San Luis · San Marcos de Arica · Santiago Wanderers · Unión Española · Unión San Felipe

Los equipos que suben o bajan van con su nombre completo (por ejemplo "Deportes Concepción"). Si un
nombre no estaba en temporadas anteriores, el robot lo avisa en el registro de la actualización
("revisa que estén bien escritos") y el equipo aparece sin escudo hasta que tenga historial.

## Lo que no trae

Sin API-Football, los partidos escritos a mano no tienen córners, tarjetas, goleadores ni árbitro.
El modelo de goles (1X2, más/menos goles, ambos marcan) funciona igual.

## Pendientes de 2026

Dos partidos de cuartos de final de 2026 quedaron sin resultado cuando se cortó la API
(Deportes Antofagasta vs Deportes Copiapó, 27-11-2026, y Magallanes vs San Marcos de Arica, 28-11-2026).
Si quieres cerrarlos, agrégalos aquí con sus goles, con la misma fecha y hora para que reemplacen al partido viejo:

```
2026-11-27,20:00,Deportes Antofagasta,Deportes Copiapó,GL,GV,Cuartos de final
2026-11-28,18:00,Magallanes,San Marcos de Arica,GL,GV,Cuartos de final
```

Si se jugaron otro día, igual sirve escribir la fecha real: el partido viejo queda como "sin jugar" y el nuevo suma a la tabla.
