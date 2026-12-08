# Historial de monedas y pedir monedas — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Que la hoja de monedas del Arcade muestre el historial real de movimientos, deje pedir monedas a otra persona (que decide cuántas da) y que comprar sin saldo lleve a pedir.

**Architecture:** En el servidor, un helper anota cada cambio de saldo en `tiendaArcade/{id}/movimientos` dentro de la misma transacción; un módulo nuevo maneja `pedidosMonedas/{de}_{para}` con funciones invocables. En la web, la hoja de monedas (`ui/tiendaArcade.ts`) gana las vistas Historial y Pedir, tarjetas de pedidos y el desvío desde los botones de comprar.

**Tech Stack:** Firebase Functions v2 (TypeScript, firebase-admin), Firestore, Vite + TypeScript (web), Vitest en ambos.

**Spec:** `docs/superpowers/specs/2026-12-08-historial-pedir-monedas-design.md`

## Global Constraints

- Tope por solicitud: **50** monedas; mínimo **1**.
- Una solicitud pendiente a la vez **por pareja** (id `${de}_${para}`); caduca a las **48 h**.
- Movimientos de 0 no se anotan.
- Los robos son anónimos: el renglón de la víctima nunca lleva el nombre del ladrón ("Alguien").
- Historial: las **50** más recientes, de la más nueva a la más vieja.
- Avisos con el sistema existente: `notificaciones/{id}` con `destino: "elegidas"`, `clientesElegidos: [id]`, `estado: "pendiente"`, `abrir: { ventana: "arcade" }` (mismo formato que `avisarSuperadas` en `functions/src/juegoDiscos.ts:353`).
- Textos en español, sin emojis (CLAUDE.md). Comentarios en el estilo del proyecto (español, con fecha y quién decidió).
- Nunca regenerar ni commitear `graphify-out/`.
- Los archivos tienen fin de línea CRLF en el árbol: editar con el editor, no con `sed`.

## Review Focus

- Responder un pedido con más de lo pedido o más de su saldo: se da el mínimo de los tres, nunca saldo negativo. (Prueba en Task 3.)
- Responder dos veces el mismo pedido (doble toque): la segunda no mueve monedas. (Prueba en Task 3.)
- Pedir a quien ya tiene un pedido tuyo vencido: se permite uno nuevo. (Prueba en Task 3.)
- Comprar con el Golden regalando la siguiente sin monedas: sigue comprando gratis, no desvía a Pedir. (Prueba en Task 6.)
- Lo que falta para comprar algo de más de 50: "Te faltan N" muestra N real, pero lo prellenado se topa en 50. (Prueba en Task 6.)

---

### Task 1: Historial en el servidor (helper, función de lectura)

**Files:**
- Create: `functions/src/movimientosMonedas.ts`
- Create: `functions/src/movimientosMonedas.test.ts`
- Modify: `functions/src/index.ts` (exportar `historialMonedas`)

**Interfaces:**
- Produces:
  - `export interface Movimiento { monedas: number; texto: string; creado: string }` (ISO en la respuesta).
  - `export function movimientoDe(monedas: number, texto: string): { monedas: number; texto: string } | null` — `null` si `monedas` es 0 o no es finito; redondea a entero.
  - `export function anotarMovimiento(tx: Transaction, clienteId: string, monedas: number, texto: string): void` — si `movimientoDe` no es null, `tx.set` en `tiendaArcade/{clienteId}/movimientos/{autoId}` con `{ monedas, texto, creado: FieldValue.serverTimestamp() }`.
  - `export const historialMonedas` (onCall, región `REGION`): `{ movimientos: Movimiento[] }`, las 50 más recientes por `creado` desc.

- [ ] **Step 1: Pruebas de `movimientoDe`**: `movimientoDe(0, "x")` es null; `movimientoDe(-3, "Banner")` es `{ monedas: -3, texto: "Banner" }`; `movimientoDe(2.7, "x")!.monedas` es 3; `movimientoDe(NaN, "x")` es null.
- [ ] **Step 2:** `cd functions && npx vitest run src/movimientosMonedas.test.ts` → FAIL (módulo no existe).
- [ ] **Step 3:** Implementar el módulo; `historialMonedas` usa `clienteDeLaSesion` (como `miTiendaArcade`) y `orderBy("creado", "desc").limit(50)`.
- [ ] **Step 4:** Misma prueba → PASS; `npx tsc --noEmit -p .` sin errores.
- [ ] **Step 5:** Commit `feat: coin history log helper and historialMonedas`.

### Task 2: Anotar cada cambio de saldo

**Files:**
- Modify: `functions/src/tiendaArcade.ts` (comprarBanner :341, comprarAspecto :357, comprarMascota :424, comprarVida :483, usarVida :497, comprarComodin :512)
- Modify: `functions/src/juegoDiscos.ts` (Glotón :274, premio en partida :295)
- Modify: `functions/src/cofre.ts` (abrirCofre :225: un renglón por premio con monedas)
- Modify: `functions/src/robos.ts` (intentarRobo :257: ladrón y víctima)
- Modify: `functions/src/rescateRobo.ts` (responderRescate :270: quien paga y quien cobra)
- Test: `functions/src/movimientosMonedas.test.ts`

**Interfaces:**
- Consumes: `anotarMovimiento` (Task 1).
- Produces: `export const TEXTOS_MOVIMIENTO` en `movimientosMonedas.ts` con las funciones de texto que usan los sitios:
  `compra(que: string)` → `que` ("Banner Neón", "Perro sorpresa", "Vida extra", "Comodín", nombre del aspecto); `revivir()` → `"Revivir en partida"`; `premioPartida()` → `"Moneda en partida"`; `gloton(juego: string)` → `` `Glotón: récord en ${juego}` ``; `roboLadron(que: string)` → `` `Robo: ${que}` ``; `roboVictima()` → `"Alguien intentó robarte"`; `rescatePagado(que)` / `rescateCobrado(que)` → `` `Rescate de ${que}` ``. El cofre usa el `texto` de cada `PremioCofre` tal cual.

- [ ] **Step 1: Prueba de anonimato:** `TEXTOS_MOVIMIENTO.roboVictima()` no contiene ningún nombre y es exactamente `"Alguien intentó robarte"`; `TEXTOS_MOVIMIENTO.gloton("Fit Bird")` es `"Glotón: récord en Fit Bird"`.
- [ ] **Step 2:** Correr → FAIL.
- [ ] **Step 3:** Agregar `TEXTOS_MOVIMIENTO` y, en cada sitio, junto a su `tx.set`, `anotarMovimiento(tx, id, despues - antes, texto)` (el delta es la diferencia de saldo que ese mismo `tx.set` escribe). En `abrirCofre`, una llamada por premio con `monedas > 0`. En robos, la víctima solo si `pago.paraLaVictima > 0`.
- [ ] **Step 4:** `npx vitest run` (todo functions) PASS y `npx tsc --noEmit -p .` sin errores.
- [ ] **Step 5:** Commit `feat: log every Arcade coin change in the history`.

### Task 3: Pedir monedas en el servidor

**Files:**
- Create: `functions/src/pedidosMonedas.ts`
- Create: `functions/src/pedidosMonedas.test.ts`
- Modify: `functions/src/tiendaArcade.ts` (`miTiendaArcade` agrega `pedidos`)
- Modify: `functions/src/index.ts`

**Interfaces:**
- Consumes: `anotarMovimiento`, `refCartera`, `carteraDesdeDoc`, `clienteDeLaSesion`, nombres de clientes (reusar el patrón de `nombresClientes` de `robos.ts:231`; moverlo a un helper exportado si hace falta).
- Produces:
  - Constantes `TOPE_PEDIDO = 50`, `HORAS_PEDIDO = 48`.
  - `type EstadoPedido = "pendiente" | "dado" | "rechazado" | "vencido"`; `interface Pedido { de: string; para: string; cuantas: number; estado: EstadoPedido; creado: string; vence: string; dadas: number; gracias: boolean }`.
  - `idPedido(de: string, para: string): string` → `` `${de}_${para}` ``.
  - `estadoActual(p: Pedido, ahora: number): EstadoPedido` → `"vencido"` si está pendiente y `ahora >= Date.parse(p.vence)`.
  - `validarPedido(de: string, para: string, cuantas: unknown, previo: Pedido | null, ahora: number): string | null` — códigos: `"a_ti_mismo"`, `"cantidad_invalida"` (no entero o fuera de 1..50), `"ya_pendiente"` (previo pendiente y no vencido). Null si vale.
  - `cuantoDar(pedidas: number, dar: unknown, saldo: number): number` → `max(0, min(entero(dar), pedidas, saldo))`.
  - Callables: `jugadoresArcade() → { jugadores: { id: string; nombre: string }[] }` (con cartera, sin uno mismo, por nombre con `localeCompare("es")`); `pedirMonedas({ para, cuantas }) → { ok: true }`; `responderPedido({ de, dar }) → { dadas: number; monedas: number }`; `graciasPedido({ para }) → { ok: true }`.
  - `miTiendaArcade` agrega `pedidos: { paraMi: { de: string; nombre: string; cuantas: number; vence: string }[]; mios: { para: string; nombre: string; cuantas: number; estado: EstadoPedido; dadas: number; gracias: boolean }[] }` (`mios`: los de los últimos 7 días).
  - Avisos: al pedir, a `para`: título `` `${nombre} te está pidiendo monedas` ``, texto `` `Te pide ${n}. ¿Le echas la mano?` ``; al responder, a `de`: `` `${nombre} te dio ${n} monedas` `` o `` `${nombre} no pudo darte monedas esta vez` ``; gracias, a quien dio: `` `${nombre} te dice ¡Gracias!` ``. Ids: `` `auto_pedido_${idPedido}_${creadoMs}` `` (y `_respuesta`, `_gracias`) para no duplicar.

- [ ] **Step 1: Pruebas:** `validarPedido("a","a",5,null,0)` → `"a_ti_mismo"`; cantidad `0`, `51`, `2.5`, `"5"` → `"cantidad_invalida"`; `50` → null; previo pendiente con `vence` futuro → `"ya_pendiente"`; previo pendiente vencido → null; previo `"dado"` → null. `cuantoDar(12, 20, 100)` → 12; `cuantoDar(12, 8, 5)` → 5; `cuantoDar(12, -3, 100)` → 0. `estadoActual` vencido/pendiente en el borde exacto de `vence`.
- [ ] **Step 2: Prueba de doble respuesta** con una función pura `aplicarRespuesta(p: Pedido, dar: number, saldoDa: number, ahora: number): { pedido: Pedido; mover: number } | "no_pendiente"` → la segunda llamada sobre el pedido ya `"dado"` devuelve `"no_pendiente"`.
- [ ] **Step 3:** Correr → FAIL.
- [ ] **Step 4:** Implementar. `responderPedido` en una transacción: lee pedido y las dos carteras, usa `aplicarRespuesta`, escribe saldos, los dos `anotarMovimiento` ("Le diste a {nombre}" / "Te dio {nombre}") y el pedido; dar 0 → `"rechazado"`. Las gracias solo si `estado === "dado"` y `gracias === false`.
- [ ] **Step 5:** PASS en todo functions y `tsc` sin errores.
- [ ] **Step 6:** Commit `feat: ask for coins between Arcade players`.

### Task 4: Historial en la hoja de monedas (web)

**Files:**
- Modify: `web/src/acciones.ts` (llamables y tipos)
- Modify: `web/src/ui/tiendaArcade.ts` (`htmlHojaMonedas` :580 y su conexión)
- Modify: `web/src/estilos.css` (estilos `ar-mn-*`)
- Test: `web/src/ui/tiendaArcade.test.ts`

**Interfaces:**
- Produces: en `acciones.ts`, `historialMonedas`, `jugadoresArcade`, `pedirMonedas`, `responderPedido`, `graciasPedido` con `llamable<...>` y los tipos de Task 3; `CarteraArcade.pedidos?` con la forma de `miTiendaArcade`. En `tiendaArcade.ts`, `export function _ponerHistorial(m: Movimiento[] | null): void` para pruebas.
- Al abrir la hoja en "inicio" se pide `historialMonedas` una vez por apertura; mientras llega: "Cargando…"; vacío: "Todavía no hay movimientos".

- [ ] **Step 1: Prueba:** con `_ponerHojaMonedas("inicio")` y `_ponerHistorial([{ monedas: 3, texto: "3er lugar semanal en Fit Bird", creado: "2026-12-08T18:00:00Z" }, { monedas: -50, texto: "Perro sorpresa", creado: "…" }])`, el HTML contiene `+3` con clase `entra`, `−50` con clase `sale`, ambos textos, y ya no contiene `Próximamente` bajo HISTORIAL; con `[]` contiene `Todavía no hay movimientos`.
- [ ] **Step 2:** Correr → FAIL.
- [ ] **Step 3:** Implementar (fecha corta con `toLocaleDateString("es-MX", { day: "numeric", month: "short" })`).
- [ ] **Step 4:** `cd web && npx vitest run src/ui/tiendaArcade.test.ts` PASS y `npx tsc --noEmit -p .`.
- [ ] **Step 5:** Commit `feat: coin history in the Arcade coins sheet`.

### Task 5: Pedir, responder y Gracias en la hoja (web)

**Files:**
- Modify: `web/src/ui/tiendaArcade.ts`, `web/src/estilos.css`
- Test: `web/src/ui/tiendaArcade.test.ts`

**Interfaces:**
- Consumes: llamables de Task 4; `cartera.pedidos`.
- Produces: `hojaMonedas` acepta `"pedir"`; `export function _ponerPedir(p: { jugadores: { id: string; nombre: string }[] | null; para: string | null; cuantas: number; falta?: number }): void` para pruebas. Acciones `data-tienda-ar`: `mn-pedir`, `pedir-para` (`data-para`), `pedir-menos`, `pedir-mas`, `pedir-enviar`, `dar` (`data-de`, cantidad de `pedir-cuantas`), `no-dar` (`data-de`), `gracias` (`data-para`).
- "Pedir monedas" ya no dice Próximamente. Cantidad con − y + entre 1 y 50. Si `cartera.pedidos.mios` tiene pendiente a esa persona: "Ya le pediste, espera su respuesta" y "Pedir" apagado.
- Tarjetas arriba en "inicio": por cada `paraMi`, "{nombre} te pide {n} monedas" con cantidad (hasta `min(n, saldo)`), "Dar" y "Ahora no"; por cada `mios` con `estado: "dado"` y `gracias: false`, "{nombre} te dio {n}" con "¡Gracias!".
- Al cargar la cartera con un `paraMi` cuyo id (`de`) no esté en `localStorage["osfit:pedidos-vistos"]`, el contador lleva la clase `con-pedido` y la hoja se abre una vez; se guarda el id.

- [ ] **Step 1: Pruebas:** vista Pedir con jugadores lista los nombres y `pedir-enviar`; con `cuantas: 50` el `+` está apagado y con `1` el `−`; con un pedido mío pendiente a "b" y `para: "b"` sale "Ya le pediste" y `pedir-enviar` apagado; en "inicio" con `pedidos.paraMi=[{de:"s",nombre:"Said",cuantas:12,…}]` sale "Said te pide 12 monedas" con `data-tienda-ar="dar" data-de="s"`; con `mios` dado sin gracias sale `data-tienda-ar="gracias"`.
- [ ] **Step 2:** Correr → FAIL.
- [ ] **Step 3:** Implementar; tras responder o pedir, recargar la cartera (`recargarTiendaArcade`) y mostrar el aviso de la tienda existente ("Listo, le pediste 12 a Said", "Le diste 8 a Said").
- [ ] **Step 4:** PASS y `tsc`.
- [ ] **Step 5:** Commit `feat: ask, give and thank for coins in the coins sheet`.

### Task 6: Si no te alcanza, a pedir monedas

**Files:**
- Modify: `web/src/ui/tiendaArcade.ts` (`noAlcanza` :266 y los botones de comprar en banners, mascotas, aspectos, vidas y comodines)
- Test: `web/src/ui/tiendaArcade.test.ts`

**Interfaces:**
- Consumes: vista Pedir de Task 5 (`_ponerPedir`, `falta`).
- Botón de comprar sin saldo: deja de estar `disabled` por falta de monedas, lleva `data-falta="{precio − monedas}"`; al tocarlo abre la hoja en "pedir" con `falta` y `cuantas = min(falta, 50)`. La vista muestra "Te faltan {falta} monedas".

- [ ] **Step 1: Pruebas:** con 5 monedas, el botón del banner (precio 10) no tiene `disabled` y tiene `data-falta="5"`; con Golden regalando (`siguienteGratis`) no lleva `data-falta`; `_ponerPedir({ …, falta: 70, cuantas: 50 })` muestra "Te faltan 70 monedas" y la cantidad 50.
- [ ] **Step 2:** Correr → FAIL.
- [ ] **Step 3:** Implementar; el `disabled` por `enviando` se queda.
- [ ] **Step 4:** `cd web && npx vitest run` (todo) PASS salvo la de Pesa Run conocida como inestable; `npm run build` sin errores.
- [ ] **Step 5:** Commit `feat: buying without enough coins opens Ask for coins`.

### Task 7: Publicar

- [ ] **Step 1:** En `docs/backlog-2.md`, punto 29, marcar "Pedir y regalar monedas" e historial como hechos (2026-12-08), con lo que quedó fuera (regalar sin que te pidan, "no recibir solicitudes").
- [ ] **Step 2:** `npx firebase deploy --only functions,hosting --non-interactive` → "Deploy complete!"; `npx firebase functions:list` incluye `historialMonedas`, `jugadoresArcade`, `pedirMonedas`, `responderPedido`, `graciasPedido`.
- [ ] **Step 3:** Commit y push a main (con autorización del entrenador).
