# Poderes en Correle pa — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Cuatro poderes que se agarran en la pista de Correle pa (x2, imán, jetpack, resorte), y que el servidor siga aceptando las partidas con x2.

**Architecture:** Toda la regla vive en `web/src/pesaRun.ts` (puro, probado con Vitest): los poderes son objetos de la pista como los batidos, y la `Carrera` lleva sus temporizadores. El jetpack y el resorte fijan la altura de la mancuerna y apagan los choques; al terminar, se despeja el tramo de adelante con la misma regla que al revivir. La UI (`web/src/ui/pesaRun*.ts`) solo los pinta y reacciona a los eventos.

**Tech Stack:** TypeScript, Vite, Vitest, canvas 2D (pseudo-3D de `pesaRun3d.ts`), Firebase Functions.

**Spec:** `docs/superpowers/specs/2026-12-09-poderes-correle-pa-design.md`

## Global Constraints

- Sin emojis en textos, comentarios ni commits (CLAUDE.md).
- Comentarios y nombres en español, como el resto del juego; las decisiones del entrenador con "(entrenador, 2026-12-09)".
- Nada de `shadowBlur` al pintar (cuesta cuadros en iPhone).
- No copiar el aspecto de Subway Surfers: los objetos son del gimnasio OSFIT (termos de pre-entreno, tenis con resorte, imán de herradura rojo con puntas plateadas, ficha dorada "x2").
- Valores: x2 10 s; imán 10 s y 8 m; jetpack 8 s a 6 m, subida 0.6 s; resorte arco de 2.5 s con cima de 5 m; primer poder desde los 150 m; 300 m entre poderes; reparto x2 30%, imán 30%, jetpack 20%, resorte 20%; `DESPEJE` (22 m) al aterrizar; servidor `msMinimos` de 6 a 3.
- No commitear ni subir nada por iniciativa propia: al final se le pregunta al entrenador.

## Review Focus

- Se acaba el jetpack (o el resorte) encima de una ruta elevada o una fosa: debe caer al piso despejado, nunca en la fosa ni contra una colchoneta. (Test en Task 2 y Task 3.)
- Agarra el jetpack del final del resorte en pleno arco: el jetpack toma el mando desde la altura en que va, sin saltos ni choques. (Test en Task 3.)
- Choca justo al aterrizar con algo que entró al despeje (un carrito rodando): el segundo de gracia lo protege. (Test en Task 2.)
- Revive con poderes activos: empieza sin ninguno y sin bono perdido. (Test en Task 1.)
- Una partida larga con x2 a tope de velocidad: el servidor la acepta. (Test en Task 5.)

---

### Task 1: Poderes en la pista, x2 y lo común

**Files:**
- Modify: `web/src/pesaRun.ts` (tipos, `Carrera`, `nuevaCarrera`, `nuevaFila`, `puntos`, `revivir`, `avanzar`, `Evento`)
- Test: `web/src/pesaRun.test.ts`

**Interfaces:**
- Produces:
  - `export type TipoPoder = "x2" | "iman" | "jetpack" | "resorte";`
  - `export interface Poder { carril: Carril; z: number; alto: number; tipo: TipoPoder; tomado: boolean }`
  - Campos nuevos de `Carrera`: `poderes: Poder[]; bono: number; x2: number; iman: number; jetpack: number; resorte: number; resorteDesde: number; resorteZ0: number; gracia: number; ultimoPoder: number` (los cuatro temporizadores son segundos que quedan; `resorteDesde` es la altura de despegue del arco y `resorteZ0` dónde empezó).
  - Constantes: `DURACION_X2 = 10`, `DURACION_IMAN = 10`, `ALCANCE_IMAN = 8`, `DURACION_JETPACK = 8`, `ALTO_JETPACK = 6`, `SUBIDA_JETPACK = 0.6`, `DURACION_RESORTE = 2.5`, `ALTO_RESORTE = 5`, `PRIMER_PODER = 150`, `SEPARACION_PODERES = 300`, `GRACIA = 1`.
  - `export function elegirPoder(r: number, sinResorte = false): TipoPoder` — con `r` en [0,1): x2 [0, .3), imán [.3, .6), jetpack [.6, .8), resorte [.8, 1). Con `sinResorte`, se reparte entre los otros tres en la misma proporción (3:3:2).
  - `export function poderActivo(c: Carrera): boolean` — algún temporizador > 0.
  - `export function volando(c: Carrera): boolean` — `jetpack > 0 || resorte > 0 || gracia > 0` (sin choques).
  - `export function despejar(c: Carrera): void` — lo que hoy hace `revivir` con los obstáculos (quitar todo entre `c.z - 1` y `c.z + DESPEJE`); `revivir` la usa.
  - `export type Evento = "batido" | "choque" | TipoPoder | null;` — el poder tomado en ese cuadro gana sobre "batido".
  - `puntos(c)` = `metros(c) + batidosTomados * PUNTOS_BATIDO + c.bono`.

- [ ] **Step 1: Tests que fallan** (en `describe("poderes")`):

```ts
it("elegirPoder reparte 30/30/20/20 y sin resorte no lo da", () => {
  expect(elegirPoder(0.1)).toBe("x2"); expect(elegirPoder(0.45)).toBe("iman");
  expect(elegirPoder(0.7)).toBe("jetpack"); expect(elegirPoder(0.9)).toBe("resorte");
  for (let r = 0; r < 1; r += 0.01) expect(elegirPoder(r, true)).not.toBe("resorte");
});
it("salen desde los 150 m, al menos cada 300 m, en el piso y en un carril sin obstáculo", () => {
  // 20 carreras con semillas distintas, corriendo 4000 m sin chocar (c.gracia = 1e9 para no chocar
  // y sin tomar poderes: vaciar c.poderes después de registrarlos). Registrar todos los poderes generados.
  // Esperar: el primero z >= 150; entre consecutivos >= 300; ninguno con colchoneta, fosa ni obstáculo
  // en su carril a menos de 1 m de su z.
});
it("x2: 10 s de metros y batidos al doble; lo ganado se queda", () => {
  const c = vacia(); c.poderes.push({ carril: 0, z: 1, alto: 0.5, tipo: "x2", tomado: false });
  expect(correr(c, 0.2)).toContain("x2");            // `correr(c, s)` = avanzar a 1/60 y juntar eventos
  const p0 = puntos(c), z0 = metros(c);
  correr(c, 5);
  expect(puntos(c) - p0).toBeGreaterThanOrEqual(2 * (metros(c) - z0) - 1);
  correr(c, 6); expect(c.x2).toBe(0);
  const p1 = puntos(c), z1 = metros(c); correr(c, 1);
  expect(puntos(c) - p1).toBe(metros(c) - z1);
});
it("otro x2 activo reinicia a 10 s, no se vuelve x4", () => { /* tomar uno, correr 4 s, tomar otro: c.x2 ≈ 10 y por metro suma 2 */ });
it("al revivir se acaban los poderes y el bono se queda", () => {
  const c = vacia(); c.x2 = 5; c.iman = 5; c.bono = 40; revivir(c);
  expect([c.x2, c.iman, c.jetpack, c.resorte, c.gracia]).toEqual([0, 0, 0, 0, 0]);
  expect(c.bono).toBe(40);
});
```

- [ ] **Step 2: Correr y ver que fallan.** `cd web && npx vitest run src/pesaRun.test.ts` — FAIL (no existen `elegirPoder`, `poderes`…).

- [ ] **Step 3: Implementar.**
  - Generación en `nuevaFila`, solo en la rama de la fila normal (no en rutas, circuitos, combos, carros ni colchonetas): si `z >= PRIMER_PODER && z - c.ultimoPoder >= SEPARACION_PODERES && !poderActivo(c)`, un poder `elegirPoder(az())` en un carril de `sinNada` (si no hay, no sale), en `z + LARGO.banca / 2`, `alto: 0.5`; quitar el batido que quede a menos de 1 m; `c.ultimoPoder = z`.
  - Tomar: como los batidos (mismo carril y altura), en `avanzar`. Al tomar x2: `c.x2 = DURACION_X2`. Los demás los activan las Tasks 2-4 (dejar el `switch` listo).
  - x2: si `c.x2 > 0`, `c.bono +=` los metros enteros ganados en el cuadro, y `+= PUNTOS_BATIDO` por batido tomado. Bajar temporizadores con `dt` (sin pasar de 0).
  - Choque: `c.x2 = c.iman = 0`. `revivir`: los cinco temporizadores en 0.
  - Filtrar `c.poderes` como los batidos (`z > c.z - 6`).

- [ ] **Step 4: Correr y ver que pasan**, con todos los tests de antes: `cd web && npx vitest run src/pesaRun.test.ts` — PASS.

### Task 2: Jetpack

**Files:**
- Modify: `web/src/pesaRun.ts` (`avanzar`, `accion`)
- Test: `web/src/pesaRun.test.ts`

**Interfaces:**
- Consumes: `Carrera.jetpack`, `gracia`, `despejar`, `volando`, constantes de Task 1.

- [ ] **Step 1: Tests que fallan:**

```ts
it("jetpack: sube a 6 m en 0.6 s, no choca con nada y sigue cambiando de carril", () => {
  const c = vacia(); tomar(c, "jetpack");                 // `tomar` = poner el poder delante y correr 0.1 s
  correr(c, 0.7); expect(c.y).toBeCloseTo(ALTO_JETPACK, 1);
  c.obstaculos.push({ carril: 0, z: c.z + 3, tipo: "maquina" }, { carril: 0, z: c.z + 10, tipo: "colchoneta", largo: 12 });
  expect(correr(c, 1)).not.toContain("choque");
  expect(accion(c, "saltar")).toBe(false);
  expect(accion(c, "izquierda")).toBe(true);
});
it("jetpack: deja filas de batidos a 6 m por donde va a volar", () => {
  const c = vacia(); tomar(c, "jetpack");
  const aire = c.batidos.filter((b) => b.alto >= ALTO_JETPACK - 0.5);
  expect(aire.length).toBeGreaterThan(30);
  expect(Math.max(...aire.map((b) => b.z))).toBeLessThan(c.z + c.vel * DURACION_JETPACK + 5);
});
it("al acabarse sobre una ruta elevada cae al piso despejado, sin fosa ni colchonetas", () => {
  const c = vacia(); c.z = 1000; rutaElevada(c, 1003); tomar(c, "jetpack"); correr(c, DURACION_JETPACK + 2);
  expect(c.terminada).toBe(false); expect(c.y).toBe(0);
});
it("un carrito que entra al despeje no la tumba en el segundo de gracia", () => {
  // terminar el jetpack, poner un carro rodando a 3 m en su carril; correr 0.5 s: no "choque".
});
```

- [ ] **Step 2: Correr y ver que fallan.**
- [ ] **Step 3: Implementar.** Al tomarlo: `jetpack = DURACION_JETPACK`, `resorte = 0` (cancela el arco), batidos a `ALTO_JETPACK` cada 1.6 m desde `c.z + 10` hasta `c.z + c.vel * DURACION_JETPACK - 5`, en un carril que cambia cada ~25 m (al vecino). Mientras dura: `y` sube lineal hasta `ALTO_JETPACK` en `SUBIDA_JETPACK` y se queda; `vy = 0`; sin gravedad, sin `contraColchonetas` ni el ciclo de choques (`volando`). `saltar` y `barrer` devuelven `false`. Al llegar a 0: `despejar(c)`, `gracia = GRACIA`, y cae con la gravedad normal.
- [ ] **Step 4: Correr y ver que pasan** (todo el archivo).

### Task 3: Resorte

**Files:**
- Modify: `web/src/pesaRun.ts`
- Test: `web/src/pesaRun.test.ts`

**Interfaces:**
- Consumes: Task 1 y Task 2 (`despejar`, `gracia`, `elegirPoder(r, true)`).
- Produces: `export function alturaResorte(t: number, desde: number): number` — la altura del arco a los `t` s: `desde + 4 * ALTO_RESORTE * (t / DURACION_RESORTE) * (1 - t / DURACION_RESORTE)`.

- [ ] **Step 1: Tests que fallan:**

```ts
it("resorte: arco de 2.5 s que llega a 5 m sobre donde despegó, sin chocar", () => {
  expect(alturaResorte(DURACION_RESORTE / 2, 0)).toBeCloseTo(ALTO_RESORTE);
  const c = vacia(); tomar(c, "resorte");
  c.obstaculos.push({ carril: 0, z: c.z + 8, tipo: "maquina" });
  let max = 0; for (let i = 0; i < 150; i++) { expect(avanzar(c, 1 / 60)).not.toBe("choque"); max = Math.max(max, c.y); }
  expect(max).toBeGreaterThan(ALTO_RESORTE - 0.3);
});
it("en lo alto hay batidos siguiendo el arco y al final un poder que no es resorte", () => {
  const c = vacia(); tomar(c, "resorte");
  const arriba = c.batidos.filter((b) => b.alto > 3);
  expect(arriba.length).toBeGreaterThan(4);
  const p = c.poderes.filter((x) => !x.tomado && x.alto > 3);
  expect(p).toHaveLength(1); expect(p[0]!.tipo).not.toBe("resorte");
  expect(p[0]!.z).toBeGreaterThan(Math.max(...arriba.map((b) => b.z)));
});
it("si agarra el jetpack del final en pleno arco, el jetpack sigue desde esa altura", () => { /* forzar el poder final a jetpack; correr; y nunca baja de golpe a 0 */ });
it("al acabarse sobre una fosa cae al piso despejado", () => { /* como el de jetpack */ });
```

- [ ] **Step 2: Correr y ver que fallan.**
- [ ] **Step 3: Implementar.** Al tomarlo: `resorte = DURACION_RESORTE`, `resorteDesde = c.y`, `resorteZ0 = c.z`; en su carril, batidos cada 1.6 m entre el 30% y el 70% del largo del arco (`c.vel * DURACION_RESORTE`), con `alto = alturaResorte(t)` del punto donde estará; un poder `elegirPoder(az(), true)` justo después del último, en la altura del arco ahí. Mientras dura: `y = alturaResorte(DURACION_RESORTE - resorte, resorteDesde)`, sin choques. Al llegar a 0: `despejar(c)`, `gracia = GRACIA`, cae normal.
- [ ] **Step 4: Correr y ver que pasan** (todo el archivo).

### Task 4: Imán

**Files:**
- Modify: `web/src/pesaRun.ts` (`Batido` gana `jalado?: boolean`; `avanzar`)
- Test: `web/src/pesaRun.test.ts`

- [ ] **Step 1: Tests que fallan:**

```ts
it("imán: jala los batidos de los tres carriles hasta 8 m adelante, a cualquier altura", () => {
  const c = vacia(); tomar(c, "iman");
  c.batidos.push({ carril: -1, z: c.z + 6, alto: 2.5, tomado: false }, { carril: 1, z: c.z + 7, alto: 0.5, tomado: false }, { carril: 1, z: c.z + 20, alto: 0.5, tomado: false });
  const antes = c.batidosTomados; avanzar(c, 1 / 60);
  expect(c.batidosTomados - antes).toBe(2);
  expect(c.batidos.filter((b) => b.jalado)).toHaveLength(2);
});
it("no jala poderes; con x2 el batido jalado vale doble; se acaba a los 10 s", () => { /* … */ });
```

- [ ] **Step 2: Correr y ver que fallan.**
- [ ] **Step 3: Implementar.** Si `iman > 0`: todo batido no tomado con `c.z - 0.5 <= b.z <= c.z + ALCANCE_IMAN` se toma (cuenta como batido, con x2 suma bono) y queda `jalado = true` para que la UI lo dibuje volando.
- [ ] **Step 4: Correr y ver que pasan.**

### Task 5: Servidor acepta las partidas con x2

**Files:**
- Modify: `functions/src/juegoDiscos.ts:54-59` (`PESA_RUN.msMinimos: 3` y su comentario: con x2 a tope son ~230 puntos/s, ~4.3 ms por punto)
- Test: `functions/src/juegoDiscos.test.ts`

- [ ] **Step 1: Test que falla:** una partida de Correle pa de 60 s con 14,000 puntos (≈233/s) se acepta; una de 60 s con 25,000 se rechaza. (Usar la misma función de validación que ya prueba el archivo.)
- [ ] **Step 2: Correr y ver que falla.** `cd functions && npx vitest run src/juegoDiscos.test.ts`
- [ ] **Step 3: Cambiar `msMinimos` a 3.**
- [ ] **Step 4: Correr y ver que pasa.**

### Task 6: Dibujo, marcador y cámara

**Files:**
- Modify: `web/src/ui/pesaRunEscena.ts` (pintar los poderes en la pista, `pintarPoder(c, v, p, reloj)`), `web/src/ui/pesaRunMancuerna.ts` (termos con fuego y estela en jetpack, tenis con resorte en el arco, imán encima con rayitas a los batidos jalados), `web/src/ui/pesaRun.ts` (meter los poderes en `cosas`; batidos `jalado` volando hacia la mancuerna según `(b.z - c.z) / ALCANCE_IMAN`; cámara: `camSuelo` sigue a `c.y` menos ~2 m mientras `volando`; marcador: un ícono por poder activo con barrita que se vacía, y la ficha dorada "x2" que late junto a los puntos; vibración corta al tomar un poder)
- Test: `web/src/ui/pesaRun.test.ts`

- [ ] **Step 1: Test que falla:** con una carrera con `x2 = 5` e `iman = 2`, el HTML del marcador trae los dos íconos y la ficha "x2" (o la función pura que lo arme, p. ej. `htmlPoderes(c): string`); sin poderes, vacío.
- [ ] **Step 2: Correr y ver que falla.**
- [ ] **Step 3: Implementar** (la moneda de la partida se pone encima de un batido: que el imán jale el batido pero la moneda se siga agarrando solo pasando por ella) con figuras planas (`caja3d`, `bola`, `poligono`, degradados simples), sin `shadowBlur`. Los objetos funcionan con cualquier aspecto de la mancuerna de la tienda.
- [ ] **Step 4: Correr y ver que pasa**, más `cd web && npx tsc --noEmit -p .`.
- [ ] **Step 5: Verlo en el juego** con `npm run dev` y el navegador: agarrar cada poder (forzar en dev la probabilidad si hace falta, sin dejarlo así) y ver que se ve bien en el piso, sobre la ruta elevada y al aterrizar.

### Task 7: Cierre

- [ ] **Step 1:** `cd web && npx vitest run && npx tsc --noEmit -p .` y `cd functions && npx vitest run && npx tsc --noEmit -p .` — todo PASS.
- [ ] **Step 2:** Actualizar el comentario de cabecera de `web/src/pesaRun.ts` con los poderes.
- [ ] **Step 3:** Preguntar al entrenador si hace commit, push y deploy (functions y web desde una copia limpia del commit).
