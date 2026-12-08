# Historial de monedas y pedir monedas (Arcade)

Fecha: 2026-12-08. Aprobado por el entrenador en la conversación ("me parece bien, trabaja en
ello"). Retoma el punto 29 del backlog 2 ("Pedir y regalar monedas", 2026-11-27), adaptado a la
cartera del Arcade (`tiendaArcade/{clienteId}`), que es donde viven las monedas desde 2026-12-06.
La cartera de Mi espacio (`monedas/{id}`) está inactiva y no se toca.

## Para qué

La hoja de las monedas (tocar el contador del Arcade) tiene dos botones de relleno:
"Pedir monedas · Próximamente" y "HISTORIAL · Próximamente". El entrenador quiere:

1. **Historial:** ver de dónde salió y a dónde se fue cada moneda.
2. **Pedir monedas:** pedirle monedas a otra persona del Arcade, que decide cuántas da.
3. **Si no te alcanza:** al querer comprar algo sin monedas suficientes, en lugar de un botón
   apagado, que te lleve directo a pedir monedas.

## Metas

- Cada cambio de saldo que hace el servidor deja un renglón en el historial, con su motivo.
- Pedir y dar monedas lo decide y lo hace el servidor (nadie se da monedas editando la app).
- Cuidados para que pedir no se vuelva molesto (aprobados): **una solicitud pendiente a la vez
  por pareja**, **caduca a las 48 h**, **tope de 50 monedas por solicitud**.
- "¡Gracias!" al recibir monedas regaladas.

## Fuera de alcance

- Reconstruir el historial pasado: no hay registro de lo de antes; **el historial empieza vacío**
  y se llena desde que se publique.
- Regalar sin que te pidan (solo se da respondiendo a una solicitud).
- La opción de "no recibir solicitudes" en Ajustes (se puede agregar después).
- Vidas y comodines en el historial: solo monedas.

## Anti-metas

- Que el historial revele quién te robó: los robos son anónimos (decisión del 2026-12-06,
  `botin` "de alguien"). El renglón de la víctima dice "Alguien", nunca el nombre.
- Que un mismo movimiento se pague o se anote dos veces si la llamada se repite.

## Cómo funciona

### Historial

- `tiendaArcade/{clienteId}/movimientos/{id}`: `{ monedas: number (+/−), texto: string,
  creado: Timestamp }`. Lo escribe solo el servidor, **en la misma transacción** que cambia el
  saldo, con un helper único (`anotarMovimiento(tx, clienteId, monedas, texto)`). Movimientos de
  0 no se anotan (p. ej. compra gratis del Golden).
- Lugares que cambian el saldo (todos anotan): compras de la tienda (banner, aspecto, mascota,
  vida, comodín), revivir comprando en partida, premios en partida (moneda dorada), Glotón
  (récord), abrir el cofre (un renglón por premio: semana del Arcade, entrenamientos, semana y mes
  sin faltas, bienvenida), robos (ladrón: costo y devolución; víctima: lo que le toca, como
  "Alguien"), rescates (pagar y cobrar) y pedir/dar monedas.
- Se lee con una función `historialMonedas` (las 50 más recientes), no directo de Firestore: así
  las reglas no cambian.
- En la hoja: bajo "HISTORIAL", renglones "+3 · 3er lugar semanal en Fit Bird" / "−50 · Perro
  sorpresa" con la fecha corta; verde lo que entra, rojo lo que sale. Vacío: "Todavía no hay
  movimientos".

### Pedir monedas

- `pedidosMonedas/{deId}_{paraId}`: `{ de, para, cuantas, estado: "pendiente" | "dado" |
  "rechazado" | "vencido", creado, vence (creado + 48 h), dadas, gracias: boolean }`. El id por
  pareja hace cumplir "una pendiente a la vez" (si existe y está pendiente y vigente, no se puede
  pedir otra a esa persona).
- `pedirMonedas({ para, cuantas })`: valida 1 ≤ cuantas ≤ 50, que `para` tenga cartera del Arcade
  y no sea uno mismo, que no haya otra pendiente vigente a esa persona; crea el pedido y un aviso
  a `para`: "Oscar te está pidiendo monedas" / "Te pide 12. ¿Le echas la mano?", que abre el
  Arcade.
- `responderPedido({ de, dar })`: quien recibió el pedido da `dar` (0 = no; hasta lo pedido y
  hasta su saldo). En transacción: baja su saldo, sube el del otro, anota los dos movimientos
  ("−8 · Le diste a Said" / "+8 · Te dio Andrea") y cierra el pedido. Avisa a quien pidió
  ("Andrea te dio 8 monedas" o "Andrea no pudo darte monedas esta vez").
- `graciasPedido({ para })`: quien recibió monedas manda "¡Gracias!" una vez (aviso a quien dio).
- `miTiendaArcade` además devuelve `pedidos`: los que me hicieron (pendientes y vigentes) y el
  estado de los míos de los últimos días (para mostrar el resultado y el botón de Gracias).
- Lista de a quién pedir: quienes tienen cartera del Arcade, menos uno mismo, con su nombre
  (como la lista de Robos), ordenada por nombre. Función `jugadoresArcade`.

### En la hoja de las monedas

- "Pedir monedas" se activa y abre la vista **Pedir**: buscador/lista de personas, cuántas
  (1 a 50, con − y +) y "Pedir". Si ya hay una pendiente a esa persona, sale "Ya le pediste,
  espera su respuesta".
- Arriba de todo, si alguien te pidió: tarjeta "Said te pide 12 monedas" con "Dar" (elige
  cuántas, hasta lo pedido y tu saldo) y "Ahora no".
- Tus pedidos respondidos: "Andrea te dio 8" con "¡Gracias!" (una vez).
- Al entrar al Arcade con un pedido nuevo para ti, el contador de monedas lleva un puntito y la
  hoja se abre sola una vez por pedido.

### Si no te alcanza

- Los botones de comprar de la tienda (banners, mascotas, aspectos, vidas, comodines) dejan de
  estar apagados por falta de monedas: al tocarlos sin saldo abren la vista **Pedir** con "Te
  faltan N monedas" y N ya puesto en cuántas (tope 50). Con el Golden regalando la siguiente,
  sigue comprando gratis como hoy.
- El botón de comprar vida dentro de los juegos (Revivir) y Robos no cambian.

## Cuidados

- Todo cambio de saldo en transacción y con su movimiento en la misma transacción.
- Sin duplicados: el pedido es uno por pareja; responder un pedido que ya no está pendiente no
  hace nada; las gracias son una sola vez.
- Avisos por el sistema que ya existe (`notificaciones/` con `destino: "elegidas"`, como
  `avisarSuperadas`), con `abrir: { ventana: "arcade" }`.
- Reglas de Firestore: `movimientos` y `pedidosMonedas` solo los escribe el servidor y no se leen
  directo desde la app (se leen por funciones). `firestore.rules` no tiene regla para
  `tiendaArcade` ni para colecciones nuevas, y Firestore niega lo que no tiene regla: no hay que
  cambiar las reglas.
- Pruebas de la lógica pura (validar pedido, tope, vencido, responder con más de lo pedido o más
  del saldo, textos de los movimientos y su anonimato en robos) y de la hoja en la web.

## Enfoques considerados

1. **Historial en una subcolección escrita en la misma transacción (elegido).** Exacto y sin
   duplicados; obliga a tocar cada lugar que cambia el saldo (unos 15), con un helper común.
2. **Historial calculado comparando el saldo antes/después en un trigger de Firestore.** Menos
   cambios en el código, pero no sabe el motivo del movimiento: el historial diría solo "+3".
3. **Pedir monedas por chat o avisos libres.** Más simple, pero el traspaso no lo haría el
   servidor y no habría tope ni caducidad. Descartado por los cuidados aprobados.

## Lo que queda al constructor

- Textos exactos de cada movimiento, siguiendo los ejemplos de arriba.
- Diseño visual de la vista Pedir y de las tarjetas, con el estilo neón de la hoja actual.
- Cómo marcar "vencido" (al leer, comparando `vence`; no hace falta un proceso programado).
