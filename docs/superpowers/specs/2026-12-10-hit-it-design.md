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
- Monedas: solo por vencer jefes. El monto se define más tarde.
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
- Monedas de jefe: la primera vez que se vence a cada jefe, por la vía de monedas que ya usa el
  Arcade, y registradas en el historial de monedas.
- Misiones: se registran como las demás, desde la partida ya validada.
- Las pantallas: mapa de niveles, nivel normal, aviso de jefe, nivel superado (el blanco se
  rompe), y choque (repite el nivel).

## Pendiente por definir
- Cuánto pagan las monedas de cada jefe.
- Tiempo mínimo por nivel para validar partidas.
- Curva exacta de los 50 niveles (se afina probando en el teléfono).
- Sonido y vibración al clavar y al chocar.

## No incluye
- Niveles más allá del 50.
- Tienda, poderes o mascotas dentro de Hit It.
- Cambios al ranking de rachas.

## Pruebas
- Pruebas puras: tabla de niveles (50 niveles, jefe cada 5), choque entre cuchillos, nivel máximo.
- Servidor: guardar rechaza saltos de nivel y partidas imposibles; la semanal usa el mejor de la
  semana.
- Compose o render no se prueban en la nube: se verifican jugando en el teléfono.
