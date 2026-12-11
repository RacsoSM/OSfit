# Hit It: juego nuevo del Arcade (diseño)

Fecha: 2026-12-10. Pedido del entrenador. Solo diseño: sin código ni merge hasta que lo apruebe.

## Qué y por qué
Un juego nuevo del Arcade del género de lanzar objetos a un blanco redondo que gira, sin chocar
con lo que ya está clavado. Es original: nombre, arte, niveles y pantalla propios. El nivel más
alto que alcanza cada clienta es su puntuación en el Arcade.

## Decidido por el entrenador
- Nombre: Hit It.
- Un toque lanza un cuchillo al blanco que gira. Si el cuchillo toca otro ya clavado, o un
  obstáculo, se pierde el intento y se repite el mismo nivel. El nivel máximo no baja.
- 50 niveles hechos a mano, con un jefe cada 5 (10 jefes). La dificultad sube poco a poco con
  más cuchillos por lanzar, cuchillos y obstáculos ya clavados, giro más rápido y cambios de
  velocidad y de sentido.
- Blancos: frutas y objetos redondos (naranja, tomate, sandía, diana, zombie, pizza, galleta,
  reloj, calabaza, planeta, ojo gigante). Los discos de gimnasio se probaron y no gustaron.
- Jefes propuestos: manzana (5), diana (10), sandía (15), zombie (20), pizza (25), galleta (30),
  reloj (35), calabaza (40), planeta (45), ojo gigante (50). Los nombres son corregibles.
- Premios: solo por vencer jefes, y solo la primera vez que se vence a cada uno. Jefe 1 (nivel 5):
  una vida extra. Jefes 2, 3 y 4 (niveles 10, 15 y 20): 1 moneda cada uno. Jefe 5 (nivel 25): un
  banner al azar de la tienda. Jefe 7 (nivel 35): un comodín. Jefe 9 (nivel 45): otro banner al
  azar. Jefe 10 (nivel 50): 10 monedas. Sin sonido por ahora.
- Misiones del Arcade: pasar niveles, vencer jefes y de puntería (pasar un nivel sin chocar,
  clavar cierta cantidad seguida).
- Marcador: Hit It es un juego más del Arcade, con sus tablas como los demás. Puntuación = nivel
  máximo. La tabla semanal guarda el nivel más alto superado en la semana y usa los mismos
  premios semanales. Cada clienta sigue desde su nivel.
- Dibujo: estilo B, formas lisas de colores vivos y sin contorno oscuro. Pantalla elegida: Brasa
  (fondo carbón con rayas, mango del cuchillo azul). Cuchillos y pantalla son propios, no se
  copia el arte ni el diseño de otros juegos.

## Enfoques considerados
- Pixel art como el resto del Arcade (A) y mitad y mitad (C): no elegidos, se eligió el plano.
- Pantallas Cítrico (claro) y Atardecer (ciruela): no elegidas; Brasa sí.
- Vidas por partida o volver al nivel 1 al chocar: no elegidos.
- Niveles infinitos o 30 más modo sin fin: no elegidos.
- Misiones solo de avance, o ninguna al inicio: no elegidas.

## Cómo (decisiones mías, corregibles)
- Web: un juego nuevo en la web de las clientas, como Torre de discos y Kettlebell Bird, dibujado
  en canvas a mano. Los 50 niveles viven en una tabla de datos (blanco, cuchillos por lanzar,
  cuchillos y obstáculos ya clavados, velocidad y cambios de sentido); jefe = nivel múltiplo de 5.
- Servidor: una colección nueva con el nivel máximo de cada clienta y su `semanal`, con las mismas
  funciones de guardar y leer que los otros juegos (`Juego` en `functions/src/juegoDiscos.ts` y
  `semanaArcade.ts`). Guardar revisa que la partida sea posible: el nivel nuevo no puede
  pasar de lo ya alcanzado más uno, ni llegar más rápido de lo mínimo que tarda un nivel.
- Premios de jefe: se entregan una sola vez por jefe, desde el servidor, sobre la cartera que ya
  tiene el Arcade (`tiendaArcade`: monedas, banners, vidas y comodines), y las monedas quedan en
  el historial de monedas. Los jefes 6 y 8 (niveles 30 y 40) no tenían premio dicho: pongo 1
  moneda cada uno, como los jefes 2 a 4 (corregible). El banner sale al azar entre los que la
  clienta aún no tiene; si ya los tiene todos, 5 monedas (corregible).
- Lanzar: sin espera entre cuchillos (entrenador, 2026-12-10); puede haber varios en el aire y, si se tira muy pegado, chocan entre ellos. Tiempo mínimo para validar una partida: 0.3 segundos por nivel nuevo. El servidor rechaza un nivel que llegue antes.
- Misiones: se registran como las demás, desde la partida ya validada.
- Las pantallas: mapa de niveles, nivel normal, aviso de jefe, nivel superado (el blanco se
  rompe), y choque (repite el nivel).

## Pendiente por definir
- La tabla exacta de los 50 niveles (cuántos cuchillos, qué tan rápido gira cada uno): la propongo
  yo en el plan y se afina jugando en el teléfono.

## No incluye
- Niveles más allá del 50.
- Sonido ni vibración por ahora.
- Tienda, poderes o mascotas dentro de Hit It.
- Cambios al ranking de rachas.

## Pruebas
- Pruebas puras: tabla de niveles (50 niveles, jefe cada 5), choque entre cuchillos, nivel máximo.
- Servidor: guardar rechaza saltos de nivel y partidas imposibles; la semanal usa el mejor de la
  semana.
- Compose o render no se prueban en la nube: se verifican jugando en el teléfono.

## Cambios posteriores (2026-12-10)

- El juego pasó de 50 a 100 niveles: 20 jefes, uno cada 5.
- Los niveles normales usan un solo blanco (tronco de madera). Los jefes 1 a 10 siguen igual; del 11 al 20 son Naranja, Dona, Balón, Queso, Tomate, Limón, Pomelo, Fútbol, Vinilo y Sol.
- Premios de los jefes 11 a 20 (supuesto, sin confirmar con Oscar): 2 monedas en 11, 12, 14, 16 y 18; vida extra en el 13; banner al azar en el 15 y el 19; comodín en el 17; 20 monedas en el 20.
- Cada intento empieza en el nivel 1; los obstáculos se dibujan como cuchillos clavados; 10 cuchillos alternativos (5 de tienda, 5 que suelta un jefe).

## Cambio del 2026-12-11: la puntuación son cuchillos clavados

La puntuación y el marcador ya no son el nivel más alto, sino los cuchillos clavados en un
intento (también los del nivel donde chocó). Cada intento empieza en el nivel 1. El cliente
manda el intento completo (`puntos` = `apilados` = cuchillos, `nivel` = niveles pasados) cuando
mejora lo confirmado; el servidor revisa que los cuchillos cuadren con el nivel
(`puntuacionPosible`, `functions/src/hitIt.ts`) y que el tiempo sea al menos 60 ms por cuchillo.
Los premios y cuchillos de jefe se pagan con `nivelMejor`, un campo aparte. Un registro viejo (en
niveles, sin `nivelMejor`) se lee como ese nivel y sus cuchillos mínimos. En la esquina de la
pantalla se ven los cuchillos clavados, y las marcas de otras personas se sitúan en el nivel donde
se quedaron según sus cuchillos.
