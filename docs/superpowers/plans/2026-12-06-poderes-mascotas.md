# Poderes de las mascotas

Fecha: 2026-12-06. Por ahora, como el resto de la tienda, solo para el administrador.

## Lo que pidió el entrenador

- Cada raza tiene **un poder fijo**: sin niveles, sin experiencia y sin porcentajes que crezcan.
- El poder solo funciona con la mascota **puesta** y con una **racha de poderes de 3 o más**.
- Debajo de 3 el poder se apaga y la mascota se ve triste. Vuelve sola al llegar otra vez a 3.
- La ruleta de Robos sigue siendo 50 y 50. Ningún poder toca la probabilidad, solo lo que se paga, lo que se pierde o a dónde van las monedas.
- La única ayuda dentro de los juegos es la revivida gratis del Pug, marcada en el récord como cualquier revivida.

## La racha de poderes

Es aparte de la racha normal, que no cambia. Va en `functions/src/rachaPoderes.ts`, con `rachaDePoderes(asistencias, hoy)`, y su gemela en `web/src/rachaPoderes.ts`.

| Día | Efecto |
|---|---|
| Asistencia (`asistio`) | Suma 1 |
| Falta entre semana sin justificar | Rompe (vuelve a 0) |
| Falta revivida por el cliente: `justificadaPorCliente`, `comodinTienda` o `ganadaEnRuleta` | Rompe |
| Falta justificada por el entrenador (`justificada` sin ninguna de esas banderas) | No suma ni rompe |
| Fin de semana sin registro | No suma ni rompe (igual que la racha normal) |
| Hoy, entre semana, sin registro todavía | Día de gracia: no rompe |

Pruebas:
- cada fila de la tabla;
- la gracia de hoy;
- una falta del entrenador entre dos asistencias da 2;
- un comodín de la tienda corta la racha;
- también la corta un revive ganado en la ruleta.

## Los poderes

Activa = `cartera.mascota === raza && rachaDePoderes >= 3`. El servidor lo calcula siempre: la página solo lo muestra.

| Mascota | Poder | Dónde se aplica |
|---|---|---|
| Pug, Siesta | 1 revivida gratis al día en los juegos del Arcade. Cuenta como revivida (el máximo sigue en 3 por partida) y sale en el récord con su corazón. | `usarVida`: si el Pug está activo y `siestaUsada !== hoy`, revive sin gastar vida ni monedas y guarda `siestaUsada = hoy`. |
| Golden, Buen chico | En la tienda, cada 5 compras la siguiente sale gratis. Solo cuentan las compras hechas con el Golden activo. | Todas las compras de la tienda (banners, mascotas, vidas, comodines) llevan un contador `comprasGolden`. Al llegar a 5, la siguiente cuesta 0 y el contador vuelve a 0. Los robos no cuentan. |
| Doberman, Guardián | Si alguien le intenta robar a quien lo trae puesto y le sale ATRAPADO, el dueño se queda con lo que perdió el ladrón, en vez de que se pierda. | `intentarRobo`: cuenta la mascota y la racha de la **víctima** en ese momento. |
| Gato naranja, Glotón | 1 moneda cada vez que se hace récord personal en un juego del Arcade. | `guardarPartida*` de los 4 juegos: si la partida supera la mejor anterior (la primera partida con puntos cuenta), suma 1 moneda. |
| Siamés, Sigiloso | Los robos cuestan 20% menos, redondeado hacia abajo, nunca menos de 1 moneda. | `costoRobo` con descuento. `listaRobos` ya muestra el precio rebajado. |
| Gato negro, Siete vidas | Si un robo sale ATRAPADO, se recupera la mitad de lo pagado, redondeada hacia abajo. | `intentarRobo`. |

Combinaciones:
- El ladrón paga el costo (rebajado si trae al Siamés).
- Si sale ATRAPADO y trae al Gato negro, recupera la mitad.
- Si la víctima trae al Doberman activo, recibe lo que el ladrón perdió de verdad (lo pagado menos lo recuperado). No se crean monedas.

Aviso del Doberman, anónimo como los demás: "Tu Doberman atrapó a alguien que te quiso robar. Te quedaste con N monedas."

Si te roban la mascota puesta, se quita como ya pasa hoy y el poder se va con ella: el ladrón lo tiene en cuanto se la ponga y tenga su racha.

Nota: mientras los precios sigan en 1 moneda de prueba, el robo cuesta 1. El Siamés no puede bajarlo de 1 y la mitad que recupera el Gato negro redondea a 0. Los dos se notan cuando suban los precios.

## Servidor (`functions/`)

1. `rachaPoderes.ts` con su prueba.
2. `poderesMascota.ts`, puro y probado en Node:
   - `PODERES`: nombre y descripción de cada raza.
   - `poderActivo(cartera, racha)`.
   - `costoConSiames(costo, activo)`.
   - `devolucionGatoNegro(pagado, activo)`.
   - `compraConGolden(cartera, precio, activo)`, que da el precio y el contador nuevo.
   - `siestaDisponible(cartera, hoy, activo)`.
3. Leer las asistencias del cliente para la racha. La lectura es la misma consulta que ya hace `revivirRacha`; se saca a un helper en `comun`.
4. `miTiendaArcade` devuelve además `rachaPoderes` y `siestaUsada`, para pintar el estado.
5. `Cartera` con los campos `comprasGolden` (número) y `siestaUsada` (fecha o null).
6. Compras de la tienda: el precio pasa por `compraConGolden`.
7. `usarVida({comprar})`: con la Siesta disponible, la usa antes que una vida guardada. Devuelve `{gratis: true}`.
8. `intentarRobo` y `listaRobos`: Siamés, Gato negro y Doberman. El registro `robos/{id}` guarda además `devuelto` y `paraLaVictima`.
9. `guardarPartida*`: el Gato naranja. La respuesta trae `monedaGloton: true` cuando la dio.

## Página (`web/`)

1. Tienda, sección Mascotas: cada mascota muestra su poder, con nombre y una línea. La puesta muestra el estado:
   - "Poder activo, racha de 4";
   - "Poder apagado: necesitas racha de 3, llevas 1".
2. Mascota que acompaña: con el poder apagado se ve triste (más gris, camina más lento, cabeza baja). Con el poder activo, normal.
3. Juegos: al morir, con la Siesta disponible, el botón dice "Revivir gratis (Siesta)" en vez del precio.
4. Robos: el costo de la lista y de la ruleta ya viene rebajado del servidor. Con ATRAPADO y el Gato negro, el resultado dice cuánto se recuperó.
5. Juegos: un aviso corto cuando el Gato naranja da una moneda: "Récord personal: tu gato naranja te dio 1 moneda."
6. Sin emojis nuevos en los textos.

## Pruebas

- Vitest en `functions/`: la racha de poderes, cada poder, las combinaciones de robo y que no se crean monedas.
- Vitest en `web/`: los textos de estado, el botón de la Siesta, la mascota triste y la gemela de la racha.
- Playwright: capturas de la tienda con un poder activo y uno apagado, y del botón de la Siesta.

## Publicar

Con el OK del entrenador:
- funciones `miTiendaArcade`, las compras de la tienda, `usarVida`, `listaRobos`, `intentarRobo` y los `guardarPartida*`;
- después, el hosting.
