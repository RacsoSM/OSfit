# Robos en el Arcade

Fecha: 2026-12-06. Pedido por el entrenador.

## Qué es

Un apartado nuevo del Arcade, **Robos**. Ahí ves una lista de las cosas que otras personas
compraron en la tienda del Arcade, ordenadas de la más valiosa a la menos valiosa, con el nombre de
su dueño. Puedes pagar para **intentar robar** una de ellas. El intento se decide con una ruleta,
50/50. Si ganas, la cosa pasa a ser tuya y la víctima la pierde.

## Decisiones del entrenador

| Tema | Decisión |
|---|---|
| Qué se puede robar | Mascotas, banners, vidas extra y comodines extra (de 1 en 1 para vidas y comodines). |
| Costo del intento | La mitad del precio de la tienda + 1: `floor(precio / 2) + 1`. Con los precios de prueba (1 moneda) sale en 1. |
| Si el robo falla | El ladrón pierde las monedas y nadie las recibe. |
| Aviso a la víctima | Siempre, sin decir quién: "Te robaron tu Siamés" o "Alguien intentó robarte tu Siamés, pero no pudo". |
| Protecciones | Ninguna: sin escudo, sin límite de intentos, sin protección a lo recién comprado. |
| Quién lo ve | Por ahora solo el administrador, igual que la tienda y las monedas. |
| Si el ladrón ya tiene esa cosa | Se puede robar igual: la víctima la pierde aunque al ladrón no le sume. |
| Minijuego | La "ruleta del atraco" (`docs/propuestas/robos-ruleta-atraco.html`): 4 gajos de ROBO y 4 de ATRAPADO, con la animación de la ruleta de la racha. No se elige color ni hay tirada de prueba. Al caer, todos los gajos se llenan del resultado. |
| Justicia | 50/50 exacto (`randomInt(2)`). La ruleta de la racha está cargada (70% a favor); esta no. |

## Reglas

- No te puedes robar a ti mismo.
- El banner exclusivo del administrador no se puede robar (no es una compra).
- Si a la víctima le roban la mascota que la acompaña o el banner que trae puesto, se le quita.
- El resultado lo decide el servidor, con azar del servidor (`node:crypto`). La página solo anima
  la ruleta hasta el color que el servidor eligió.
- Todo pasa en una sola transacción: cobrar al ladrón, comprobar que la víctima todavía tiene la
  cosa, y moverla si ganó. Si la víctima ya no la tiene, no se cobra (`ya_no_lo_tiene`).
- Cada intento queda anotado en `robos/{id}` (ladrón, víctima, qué, costo, resultado, fecha), que
  solo lee el servidor. La víctima nunca recibe el id ni el nombre del ladrón.

## "Más valiosas"

Se ordena por el precio de la tienda. Con empate (hoy todo vale 1): mascotas, banners, comodines
extra y vidas extra, en ese orden; después por nombre del dueño. Las vidas y los comodines salen
en un solo renglón por dueño ("Vidas extra · tiene 3"), y se roba 1.

## Servidor (`functions/src/robos.ts`)

- `listaRobos()` → `{ monedas, objetos: [{ victima, dueno, tipo, id, nombre, cantidad, precio, costo }] }`,
  máximo 60 renglones, sin las cosas propias.
- `intentarRobo({ victima, tipo, id })` → `{ exito, objeto, monedas }`.
  Errores: `sin_monedas`, `ya_no_lo_tiene`, `a_ti_mismo`, `objeto_invalido`.
- Aviso a la víctima: documento en `notificaciones/` (lo manda `enviarNotificacion`), que abre el Arcade.
- Las dos funciones exigen ser administrador mientras se prueba.

## Web

- En el Arcade, un segundo cuadrito debajo del de la tienda abre **Robos** a pantalla completa
  (mismo marco que la tienda).
- Cada renglón: dibujo de la cosa, su nombre, el dueño y el botón "Robar · 🪙 costo".
- Al tocar Robar se abre la ruleta del atraco a pantalla completa (fondo de noche con reflector),
  con lo que intentas robar en el centro y un solo botón "Girar". Al caer, todos los gajos se
  llenan de ROBO (destellos dorados) o de ATRAPADO (torreta roja y azul).

## Fuera de alcance por ahora

- Ganar monedas (todavía no se ganan).
- Abrirlo a todas las clientas (va junto con abrir la tienda).
- Precios reales de la tienda.
