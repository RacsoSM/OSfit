# Poderes en Correle pa

Fecha: 2026-12-09. Pedido del entrenador.

## Qué y por qué

El entrenador quiere que en Correle pa haya poderes que se agarran en la pista, como en los corredores
sin fin del estilo de Subway Surfers: un **x2** que multiplica el contador un rato, un **jetpack** que te
hace volar sin obstáculos un rato y un **resorte** que te lanza alto y, al final del salto, deja poderes
y batidos en el aire para agarrarlos. Después agregó un **imán** que jala los batidos.

Se tienen que llevar bien con lo que ya hay: rutas elevadas de colchonetas, fosas de hule espuma,
carritos que ruedan y máquinas encima de las colchonetas.

## Metas

- Cuatro poderes que aparecen en la pista y se agarran pasando por encima, como los batidos.
- Que se sientan como en esos juegos: el jetpack de verdad vuela por encima de todo, el resorte lanza
  alto con una línea de premios en lo alto, el x2 se nota en el marcador.
- Que nunca te maten por algo que no viste: al terminar el jetpack o el resorte, caes en un tramo despejado.
- Que las partidas con poderes se sigan guardando (el servidor revisa los puntos por tiempo).

## No metas

- No se compran en la tienda ni se mejoran (duración más larga, etc.). Solo se agarran en la pista.
- No van en Turbo Shake ni en los otros juegos.
- No cambian las misiones, la tienda ni los aspectos.

## Anti-metas

- **No se copia el aspecto de Subway Surfers** (sus dibujos, iconos, colores o estilo). Se copia cómo se
  sienten. El aspecto es del gimnasio OSFIT, con las figuras planas que ya usa Correle pa.
- Que un poder te deje caer encima de una máquina o en una fosa sin chance de reaccionar.
- Que una partida con x2 la rechace el servidor y no se guarde.
- Que baje la fluidez en iPhone (sin `shadowBlur`, igual que el resto del escenario).

## Enfoques considerados

1. **Poderes como objetos de la pista, en las reglas del juego (elegido).** Viven en `web/src/pesaRun.ts`
   junto a los batidos y se prueban con Vitest. El jetpack sube de verdad a la mancuerna y el resorte es
   un lanzamiento con su arco; los dos ignoran los choques mientras duran.
2. Jetpack a ras de piso atravesando obstáculos: más simple, pero no se siente volar. Descartado.
3. Poderes comprados en la tienda antes de jugar: no es lo pedido. Descartado.

El entrenador eligió el 1.

## Cómo funciona

### Aparecer en la pista

- Un poder flota en un carril libre de una fila, a la altura de los batidos, girando y brillando.
- Desde los 150 m. Entre un poder y el siguiente, al menos 300 m (decisión mía: unos 20-25 s al
  principio, más seguido en metros que en tiempo cuando vas rápido). Nunca sale uno mientras hay otro
  activo.
- Cuál sale: x2 30%, imán 30%, jetpack 20%, resorte 20% (decisión mía; el entrenador aprobó 40/30/30 antes de que existiera el imán).
- No salen dentro de una ruta elevada ni de un circuito de colchonetas (solo en el piso), para no
  ponerlos en sitios imposibles.
- Se agarra igual que un batido: pasar por su carril a su altura. Se puede agarrar en el aire.

### x2

- Dura **10 s** (decisión mía).
- Mientras dura, cada metro y cada batido valen el doble. Lo extra se acumula aparte (`bono`), así que
  los puntos son `metros + batidos × 5 + bono`. Cuando se acaba, lo ganado se queda.
- Si agarra otro x2 estando activo, se reinicia a 10 s (no se vuelve x4).
- En el marcador: junto a los puntos, una ficha dorada "x2" que late, con una barrita que se vacía.

### Imán

- Dura **10 s** (decisión mía).
- Jala los batidos de los tres carriles que estén hasta **8 m adelante** y a cualquier altura que se vea
  (también los de arriba de las colchonetas): vuelan hacia la mancuerna y cuentan al llegar.
- No jala poderes ni la moneda de la partida: esos se siguen agarrando pasando por encima.
- Funciona junto con los otros: con jetpack jala los batidos del aire, con x2 cada batido jalado vale doble.
- Si agarra otro imán estando activo, se reinicia a 10 s.
- Aspecto: un imán de herradura rojo con puntas plateadas. Activo, la mancuerna lo lleva encima y salen
  rayitas hacia los batidos que jala. En el marcador, su ícono con una barrita que se vacía.

### Jetpack

- Dura **8 s** (decisión mía).
- Al agarrarlo, la mancuerna sube en ~0.6 s a **6 m** (más alto que una máquina encima de una pila de
  colchonetas, ~4.2 m) y se queda ahí. Se sigue cambiando de carril; saltar y barrerse no hacen nada.
- **No choca con nada** mientras vuela.
- La pista de abajo se sigue generando normal, para que se vea que vas por encima de todo.
- Por el aire salen filas de batidos a 6 m, que cambian de carril de vez en cuando, para tener qué
  agarrar.
- Al acabarse: unos **22 m por delante se despejan** (lo mismo que al revivir, `DESPEJE`: se quita todo,
  incluso fosas y colchonetas) y la mancuerna baja suave al piso en ese tramo. Así nunca cae en una fosa ni
  encima de una máquina.
- Aspecto: dos termos de pre-entreno a la espalda echando fuego, con una estela. En el marcador, su
  ícono con una barrita que se vacía.
- La cámara sube un poco mientras vuela para que se vea la mancuerna y lo de abajo.

### Resorte

- Es un **lanzamiento**, no un poder de duración: al agarrarlo, la mancuerna sale disparada en un arco de
  **~2.5 s** que llega a **~5 m** y baja (decisión mía; el arco es fijo, no depende de la gravedad del
  salto normal).
- Mientras dura el arco **no choca con nada**, y puede caer encima de las colchonetas aunque el salto haya
  empezado en el piso (normalmente eso es chocar).
- **En lo alto del arco hay una línea de batidos** en su carril, y **al final de la línea, un poder** (x2, imán o
  jetpack; resorte no, para que no se encadene sin fin). Pidió el entrenador: "en el aire haya poderes al
  final de tu salto". Decisión mía: el poder del final sale siempre.
- Al bajar, igual que el jetpack: **22 m despejados** por delante y cae en el piso.
- Aspecto: unas tenis con resorte de colores. Al agarrarlas, la mancuerna se aplasta y sale disparada
  con chispas.

### Ajustes tras la revisión final

- El despeje al aterrizar cubre al menos lo que se recorre en el segundo de gracia más 3 m (a tope
  de velocidad, ~31 m), para que la gracia siempre acabe en piso despejado. Si corta unas colchonetas
  o una fosa, se alarga hasta donde se acaban (no se cae a media ruta elevada).
- El resorte despeja en la cima del arco lo que queda de bajada y donde va a caer, para no hundirse en
  colchonetas al bajar. Los batidos y el poder del arco se quedan.
- Un carrito quita los poderes de su carril igual que quita los batidos (desde 18 m antes del cruce).
- La moneda de la partida no se coloca mientras vuela; si la pasa volando o en el segundo de gracia sin
  poder tomarla, se vuelve a colocar más adelante.

### Cambios del entrenador tras probarlo (2026-12-09)

- **Resorte más alto y más largo:** el arco dura **4.5 s** (antes 2.5) y sube **8 m** (antes 5), "para
  recoger más batidos". Los batidos van del 20% al 80% del arco (antes del 30% al 70%).
- **El jetpack ya no quita nada al aterrizar** ("que no se eliminen"): al agarrarlo se calcula dónde
  va a caer y la pista deja ese tramo libre; mientras vuela solo salen filas sencillas (sin rutas
  elevadas, circuitos, combos, carritos ni colchonetas). Si al acabarse hay algo abajo (por ejemplo, una
  ruta elevada que ya existía), sigue volando, con batidos en el aire, hasta que haya piso libre en lo
  que recorre al bajar y en el segundo de gracia.
- **El resorte tampoco quita nada al caer** (entrenador, 2026-12-09): igual que el jetpack, al agarrarlo
  la pista deja libre donde va a caer y durante el arco solo salen filas sencillas. Pasada la cima, si
  el final de la bajada (por debajo de ~2.5 m) o lo que dura la gracia no está libre, flota en la cima
  hasta que lo esté. Ya no hay despeje al aterrizar (solo al revivir, como siempre).
- Los iconos de los poderes, en la pista y en el marcador, son mucho más grandes y notables: en la
  pista llevan una columna de luz. Después el entrenador pidió "el puro objeto": en la pista ya no hay
  moneda, aro, rayos ni círculos detrás; solo el objeto, más grande, que se mece, con un brillo de su
  color pegado a la silueta (el x2 son solo las letras doradas).
- **x2 de 30 s** (el triple; antes 10). La validación del servidor (3 ms por punto) ya contaba con
  el x2 todo el tiempo, así que no cambia.
- **Despegue y bajada del jetpack** ("que la animación mejore mucho"): el despegue dura 1 s, sube
  rápido, se pasa un poco de los 6 m y se acomoda; sale una llamarada con humo, una onda naranja en
  el piso, una sacudida y vibración. Volando, los termos sueltan estela de fuego. Al acabarse ya no
  cae libre: baja frenando 1.2 s (empieza y termina despacio) con el fuego fuerte, sin choques ni
  saltos; al tocar piso, onda cian, polvo, se aplasta y vibra, y luego su segundo de gracia. El
  tramo libre donde aterriza cuenta esa bajada.

### Choques, vidas y pausa

- Si choca con un x2 o un imán activo, se acaban. Si revive (vida extra), empieza sin poderes.
- Durante el jetpack y el resorte no se puede chocar, así que no aplica.

### Lo que supone que los puntos van con los metros

- **Las metas de récord en la pista** (`web/src/ui/pesaRun.ts`, `falta = carrera.z - puntos(carrera)`): se
  colocan una vez, cuando aparecen a la vista, donde rebasarías ese récord sin más batidos. Con x2
  activo llegas al récord antes de cruzar la meta. Decisión mía: se queda así (no se mueven, porque moverse
  ya se había quitado a propósito); es una diferencia chica y solo mientras dura el x2.
- **La moneda dentro de la partida** se coloca cuando los puntos se acercan a su meta: con x2 sale un poco
  antes en metros. No hace falta cambiarla.

### Servidor

- `functions/src/juegoDiscos.ts`, `PESA_RUN.msMinimos` baja de **6 a 3** ms por punto. A tope (28 m/s, con
  batidos) son ~115 puntos/s; con x2, ~230/s, o sea ~4.3 ms por punto. 3 deja margen. Se actualiza su
  comentario y su test.
- No se manda nada nuevo al servidor: solo los puntos y la duración, como hoy.

## Dónde va

- Reglas: `web/src/pesaRun.ts` (poderes en la pista, su generación, los tiempos, `bono`, el arco del
  resorte, el vuelo, el despeje) y sus tests en `web/src/pesaRun.test.ts`.
- Dibujo: `web/src/ui/pesaRunEscena.ts` (los poderes en la pista), `web/src/ui/pesaRunMancuerna.ts` (imán, termos,
  tenis, estela) y `web/src/ui/pesaRun.ts` (marcador, cámara, sonidos o vibración).
- Servidor: `functions/src/juegoDiscos.ts` y su test.

## Lo que queda al que lo construya

- Los números finos (duraciones, alturas, probabilidades) se pueden ajustar tras probarlo, avisando.
- Cómo se ven exactamente los cuatro objetos y el marcador, con el estilo de Correle pa.
- Cómo combina con los aspectos de la mancuerna de la tienda: los termos y las tenis se dibujan encima
  de cualquier aspecto.
