# Misiones del Arcade

Fecha: 2026-12-08. Pedido del entrenador: "agregaremos arriba de la tienda un nuevo apartado de
Misiones, donde podremos reclamar recompensas realizando ciertos desafíos". Para qué: que la gente
**use más el Arcade y Robos**.

## Metas

- Un botón **MISIONES** en la barra del Arcade, arriba de TIENDA (mismo estilo que TIENDA y ROBOS),
  que abre una pantalla con las misiones.
- **2 misiones diarias** (se renuevan a medianoche de Mazatlán) y **3 semanales**, más difíciles (se
  renuevan el lunes, junto con las tablas semanales).
- Cada misión muestra su avance ("3/5"), que se actualiza mientras juegas; al completarla, botón
  **Reclamar**.
- Recompensas solo de **1 moneda, 2 monedas o 1 vida extra**. "No quiero regalar monedas a lo tonto."

## Fuera de alcance

- Logros de una sola vez por niveles (se pueden agregar después sin rehacer esto).
- Misiones de entrenar o de asistencia.
- Elegir o cambiar las misiones (salen al azar, iguales para todos).

## Anti-metas

- Que el teléfono decida que una misión está cumplida: lo decide el servidor, como las monedas.
- Reclamar dos veces la misma misión.
- Contar lo que hiciste antes de que saliera la misión.

## Las misiones

**Diarias** (salen 2 al azar de esta lista; las mismas para todos ese día):

| Misión | Avance | Premio |
|---|---|---|
| Juega los 5 juegos al menos una vez | 0/5 | 1 vida extra |
| Juega 8 partidas en cualquier juego | 0/8 | 1 moneda |
| Supera tu récord en algún juego | 0/1 | 1 moneda |
| Intenta un robo | 0/1 | 1 moneda |
| Juega 3 partidas de {juego del día} | 0/3 | 1 moneda |
| Alcanza {X} puntos en {juego del día} | 0/1 | 1 moneda |

- {juego del día}: uno de los 5, al azar con la fecha.
- {X}: el **promedio de los récords de todos en ese juego** (la mejor partida de siempre de cada
  quien), calculado una vez al empezar el día y redondeado a un número limpio (a 5 si es menos de
  100, a 10 si es menos de 1000, a 50 si no). Mínimo 1.

**Semanales** (salen 3 al azar de esta lista; las mismas para todos esa semana):

| Misión | Avance | Premio |
|---|---|---|
| Mantén el 1er lugar semanal en cualquier juego al menos 8 horas seguidas | 0/1 | 2 monedas |
| Juega 20 partidas en cualquier juego | 0/20 | 1 vida extra |
| Logra 2 robos exitosos | 0/2 | 2 monedas |
| Supera tu récord en 3 juegos distintos | 0/3 | 2 monedas |
| Juega el Arcade 4 días distintos de la semana | 0/4 | 1 vida extra |

Tope aproximado: unas 2 monedas al día y 6 a la semana (unas 20 al mes), contra precios de 10 un
banner y 50 una mascota.

## Cómo funciona

- **Qué misiones tocan:** se eligen con la fecha (el día o el lunes) como semilla, así que son las
  mismas para todos sin guardar nada; la misma función en el servidor y en la web.
- **Contar lo que haces** (en el servidor, por persona, `misionesArcade/{clienteId}`):
  - al guardar una partida (el mismo lugar del servidor para los 5 juegos): partidas del día y de
    la semana, juegos distintos jugados hoy, partidas por juego hoy, récord superado (hoy y juegos
    distintos en la semana), mejor puntaje de hoy por juego, días distintos de la semana con
    partida;
  - al intentar un robo: robos intentados hoy y robos exitosos de la semana.
  - Los contadores llevan su día o su semana; al cambiar, empiezan de cero.
- **1er lugar 8 horas:** al guardar una partida que cambia el líder de una tabla semanal, se anota
  desde cuándo va primero el nuevo líder (`lideresArcade/{juego}_{lunes}`). La misión está cumplida
  si alguien lleva 8 horas seguidas como líder de cualquier juego esa semana: se revisa al leer las
  misiones (sigue de líder y ya pasaron 8 h) y al perder el primer lugar (si duró 8 h, queda
  anotado como cumplida). Empates: el líder sigue siendo quien ya iba primero; solo cambia cuando
  alguien lo **supera** (más puntos, no igual).
- **Reclamar:** el servidor revisa que esté cumplida y no reclamada, suma el premio a la cartera del
  Arcade y lo anota en el historial de monedas ("Misión: Juega 8 partidas"). Si es vida extra, suma
  a las vidas. Queda marcada como reclamada para ese día o semana.
- **Funciones:** `misMisiones` (las de hoy y la semana con su avance, si están cumplidas o
  reclamadas, y cuándo se renuevan) y `reclamarMision({ id })`.

## Pantalla

```
MISIONES                                 [moneda] 40
HOY · se renuevan en 5 h 12 min
  Juega los 5 juegos al menos una vez        3/5   1 vida
  [=========-------]
  Alcanza 320 puntos en Fit Bird              -    2 monedas     [Reclamar]
ESTA SEMANA · se renuevan en 3 días
  Juega 20 partidas en cualquier juego      12/20  1 vida
  Logra 2 robos exitosos                     1/2   2 monedas
  Mantén el 1er lugar 8 horas                 -    2 monedas
```

- Mismo estilo de pantalla completa que Robos y la Tienda, con flecha para regresar.
- Barra de avance por misión; las cumplidas brillan con su botón Reclamar; las reclamadas, en gris
  con "Reclamada".
- Al reclamar, la animación de recibir monedas (o vida) que ya existe.
- Un puntito en el botón MISIONES cuando hay alguna por reclamar.

### Aviso de avance (entrenador, 2026-12-08)

"Que cuando se cumpla algo de alguna misión, aparezca el progreso en un pequeño pop-up de unos 3
segundos arriba a la derecha que no interrumpa la experiencia de juego."

- Al guardar una partida o intentar un robo, el servidor regresa las misiones que avanzaron con esa
  acción (`avances: { texto, avance, meta, cumplida }[]`).
- La app muestra un aviso chico arriba a la derecha, unos 3 segundos: "Juega 8 partidas · 4/8", o
  "¡Misión cumplida! Juega 8 partidas · Reclámala en Misiones". Si avanzaron varias, una tras otra.
- No se puede tocar ni tapa los controles: no detiene el juego ni recibe toques (los pasa al juego).
  Respeta el área segura del iPhone.

## Enfoques considerados

1. **Diarias y semanales que se renuevan (elegido por el entrenador).** Da una razón para entrar
   todos los días. Requiere contar partidas y robos por día y por semana.
2. **Logros de una sola vez por niveles.** Más simple, pero se acaban y dejan de empujar.
3. **Ambos.** Lo más completo, casi el doble de trabajo; los logros quedan para después.

## Lo que queda al constructor

- Textos exactos y diseño visual, en el estilo neón del Arcade.
- El sorteo con semilla: que dos misiones del mismo día no se repitan y que "Juega 3 partidas de
  {juego}" y "Alcanza {X} en {juego}" usen el mismo juego del día si salen juntas.

## Misiones semanales de entrenamiento (entrenador, 2026-12-09)

Además de las 3 semanales del Arcade (sorteadas), salen **todas las semanas** dos de entrenamiento:

- `recordEjercicio`: "Haz un nuevo récord en cualquier ejercicio en tu entrenamiento". Misma regla que la
  pastilla "Récord" del resumen: en uno con peso, su mejor serie (1RM de Epley) supera la mejor de sus
  entrenamientos anteriores; en uno corporal, más reps. La primera vez que hace un ejercicio no cuenta.
- `horasSemana`: "Acumula 5 horas de entrenamiento esta semana" (`META_MINUTOS_SEMANA` = 300). Suma de lo
  que duró cada entrenamiento de lunes a hoy (de "Iniciar" a "Terminar", como la duración de la asistencia),
  con tope de 3 horas por entrenamiento (`MAX_MINUTOS_SESION`) por si deja uno abierto. Unos 3 días.
  Reemplazó a `kgSemana` (5,000 kg levantados) el mismo 2026-12-09: el entrenador dijo que no era suficiente.

Premio: 2 monedas cada una. No llevan contador: se calculan al leer, de `clientes/{cid}/sesiones`
(`ejercicioDe` en `misionesFunciones.ts`), así que corregir o borrar un entrenamiento las ajusta solo.
