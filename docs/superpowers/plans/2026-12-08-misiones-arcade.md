# Misiones del Arcade — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Un apartado de Misiones en el Arcade con 2 misiones diarias y 3 semanales que avanzan al jugar y robar, se reclaman por recompensas chicas y avisan su avance con un pop-up de 3 s.

**Architecture:** Un módulo puro en el servidor (`misionesArcade.ts`) define el catálogo, el sorteo por fecha, los contadores y el avance. `guardarPartida` (los 5 juegos) e `intentarRobo` actualizan los contadores de `misionesArcade/{id}` y regresan `avances`; `lideresArcade/{juego}_{lunes}` lleva quién va primero desde cuándo. `misMisiones` y `reclamarMision` sirven a una pantalla nueva en la web; un aviso no bloqueante muestra los avances.

**Tech Stack:** Firebase Functions v2 (TypeScript), Firestore, Vite + TypeScript, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-08-misiones-arcade-design.md`

## Global Constraints

- 2 diarias (se renuevan a medianoche de Mazatlán, `hoyEnMazatlan()`), 3 semanales (lunes, `lunesDe()`), iguales para todos, sorteadas con la fecha como semilla, sin repetir.
- Premios: diarias — "Juega los 5 juegos" 1 vida; "Juega 8 partidas", "Supera tu récord", "Intenta un robo", "Juega 3 partidas de {juego}", "Alcanza {X} puntos en {juego}" 1 moneda cada una. Semanales — "Mantén el 1er lugar semanal … 8 horas seguidas" 2 monedas; "Juega 20 partidas" 1 vida; "Logra 2 robos exitosos" 2 monedas; "Supera tu récord en 3 juegos distintos" 2 monedas; "Juega el Arcade 4 días distintos" 1 vida.
- {X}: promedio de `mejor` de todos en ese juego, calculado una vez al día y guardado; redondeo a 5 (<100), a 10 (<1000), a 50 (resto); mínimo 1.
- Solo cuenta lo hecho desde que salió la misión. Lo decide el servidor. No se reclama dos veces.
- Al reclamar: monedas o vidas a `tiendaArcade/{id}` y renglón en el historial "Misión: {texto}" (`anotarMovimiento`).
- Aviso de avance: arriba a la derecha, ~3 s, `pointer-events: none`, uno tras otro, respeta `env(safe-area-inset-*)`.
- Empates por el 1er lugar: el líder solo cambia si lo **superan** (más puntos).
- Sin emojis. Archivos CRLF: editar con el editor. No tocar `graphify-out/`.

## Review Focus

- Medianoche o lunes a media partida: la partida cuenta para el día/semana en que se guarda (prueba en Task 2).
- Reclamar dos veces (doble toque) o reclamar una no cumplida: no paga (prueba en Task 4).
- El líder de 8 h que nadie supera y nadie vuelve a jugar: se cumple al leer `misMisiones` (prueba en Task 3).
- Un juego sin nadie con récord para el promedio de {X}: X = 1, no NaN (prueba en Task 1).
- Una misión cumplida y reclamada no vuelve a avisar en el pop-up (prueba en Task 2).

---

### Task 1: Catálogo, sorteo y avance (puro)

**Files:** Create `functions/src/misionesArcade.ts`, `functions/src/misionesArcade.test.ts`.

**Interfaces — Produces:**
- `type IdMision = "cincoJuegos" | "ochoPartidas" | "recordDia" | "unRobo" | "tresDelJuego" | "alcanzaX" | "lider8h" | "veintePartidas" | "dosRobos" | "recordTres" | "cuatroDias"`; `DIARIAS: IdMision[]` (las 6 primeras), `SEMANALES: IdMision[]` (las 5 últimas).
- `interface Premio { monedas: number; vidas: number }`; `PREMIOS: Record<IdMision, Premio>` con los valores de Global Constraints.
- `JUEGOS_MISION: { clave: string; nombre: string }[]` (las 5 claves de `juegoDiscos.ts`: torreDiscos, kettlebellBird, boxJump, pesaRun, turboShake).
- `sortear<T>(lista: readonly T[], n: number, semilla: string): T[]` — determinista, sin repetir.
- `misionesDelDia(hoy: string): IdMision[]` (2), `juegoDelDia(hoy: string): { clave; nombre }`, `misionesDeLaSemana(lunes: string): IdMision[]` (3).
- `redondearUmbral(promedio: number): number`.
- `interface Contadores { dia: string; partidasDia: number; juegosDia: string[]; partidasPorJuegoDia: Record<string, number>; mejorDiaPorJuego: Record<string, number>; recordDia: number; robosDia: number; semana: string; partidasSemana: number; juegosRecordSemana: string[]; diasSemana: string[]; robosExitososSemana: number; lider8h: boolean; reclamadas: string[] }` (`reclamadas`: `"{fecha o lunes}:{id}"`).
- `contadoresVacios(hoy: string, lunes: string): Contadores`; `alDia(c: Contadores, hoy, lunes): Contadores` (reinicia lo del día o de la semana si cambió).
- `avanceDe(id: IdMision, c: Contadores, extra: { juego: string; umbral: number; liderAhora8h: boolean }): { avance: number; meta: number }`; `textoDe(id, extra: { juegoNombre: string; umbral: number }): string`.

- [ ] Pruebas: `sortear` igual con la misma semilla y sin repetidos; `misionesDelDia("2026-12-08")` 2 ids de `DIARIAS`; `misionesDeLaSemana` 3 de `SEMANALES`; `redondearUmbral(87)`=85, `(342)`=340, `(1234)`=1250, `(0)`=1, `(NaN)`=1; `PREMIOS.alcanzaX` = `{monedas:1,vidas:0}`, `PREMIOS.lider8h` = `{monedas:2,vidas:0}`, `PREMIOS.cincoJuegos` = `{monedas:0,vidas:1}`; `avanceDe("cincoJuegos", c con 3 juegos)` = `{avance:3, meta:5}`; `avanceDe("alcanzaX")` cumple cuando `mejorDiaPorJuego[juego] >= umbral`; `alDia` con día nuevo pone en cero lo diario y conserva lo semanal.
- [ ] Correr → FAIL. Implementar. Correr → PASS. Commit `feat: Arcade missions catalog and progress rules`.

### Task 2: Contar partidas y robos, y regresar los avances

**Files:** Modify `functions/src/misionesArcade.ts` (+ test), `functions/src/juegoDiscos.ts` (`guardarPartida` :213), `functions/src/robos.ts` (`intentarRobo` :257).

**Interfaces — Consumes:** Task 1. **Produces:**
- `contarPartida(c: Contadores, p: { juego: string; puntos: number; record: boolean; hoy: string; lunes: string }): Contadores`; `contarRobo(c, r: { exito: boolean; hoy; lunes }): Contadores`.
- `avancesEntre(antes: Contadores, despues: Contadores, ids: IdMision[], extra): { id: IdMision; texto: string; avance: number; meta: number; cumplida: boolean }[]` — solo las que subieron y no estaban reclamadas.
- `async function registrarEnMisiones(clienteId: string, cambiar: (c: Contadores) => Contadores): Promise<Avance[]>` — transacción en `misionesArcade/{id}`; si falla, `logger.error` y `[]`.
- `guardarPartida` y `intentarRobo` agregan `avances` a su respuesta.

- [ ] Pruebas: `contarPartida` suma día y semana, agrega el juego una sola vez a `juegosDia`, guarda el mejor del día por juego, `record` suma `recordDia` y agrega a `juegosRecordSemana` sin repetir, agrega el día a `diasSemana` sin repetir; una partida guardada el día siguiente reinicia lo diario (`alDia` dentro); `contarRobo` suma `robosDia` y, si `exito`, `robosExitososSemana`; `avancesEntre` no incluye misiones reclamadas ni las que no cambiaron, y marca `cumplida` cuando `avance >= meta`.
- [ ] FAIL → implementar → PASS → `cd functions && npx vitest run` todo PASS → commit `feat: count games and robberies for missions`.

### Task 3: 1er lugar durante 8 horas

**Files:** Modify `functions/src/misionesArcade.ts` (+ test), `functions/src/juegoDiscos.ts`.

**Interfaces — Produces:**
- `interface Lider { lider: string; puntos: number; desde: string }` en `lideresArcade/{clave}_{lunes}`.
- `siguienteLider(previo: Lider | null, mejor: { clienteId: string; puntos: number } | null, ahora: string): { lider: Lider | null; cumplioAnterior: string | null }` — cambia solo si `mejor.puntos > previo.puntos`; `cumplioAnterior` es el id del líder que pierde tras ≥ 8 h.
- `lleva8h(l: Lider | null, clienteId: string, ahora: number): boolean`.
- En `guardarPartida`, tras guardar: calcula el 1º semanal de `registros`, actualiza el líder y, si `cumplioAnterior`, `registrarEnMisiones(ese, c => ({ ...c, lider8h: true }))`.

- [ ] Pruebas: empate no cambia el líder; superar lo cambia con `desde = ahora`; perder tras 8 h exactas da `cumplioAnterior`, tras 7 h 59 min no; `lleva8h` verdadero solo para el líder y con 8 h.
- [ ] FAIL → implementar → PASS → commit `feat: track who holds first place for the 8-hour mission`.

### Task 4: misMisiones y reclamarMision

**Files:** Modify `functions/src/misionesArcade.ts` (+ test), `functions/src/index.ts`.

**Interfaces — Produces:**
- `umbralDelDia(hoy: string): Promise<{ juego; nombre; umbral }>` — en `misionesDia/{hoy}`, se crea una vez (transacción) con el promedio de `mejor` de la colección del juego del día.
- `interface MisionVista { id: IdMision; texto: string; avance: number; meta: number; premio: Premio; cumplida: boolean; reclamada: boolean }`.
- `misMisiones() → { hoy: MisionVista[]; semana: MisionVista[]; renuevaDia: string; renuevaSemana: string; porReclamar: number }` (ISO de medianoche de Mazatlán y del lunes siguiente). `lider8h` también se cumple si `lleva8h` en cualquiera de los 5 juegos esta semana.
- `puedeReclamar(id: IdMision, c: Contadores, vigentes: IdMision[], clave: string, cumplida: boolean): string | null` — `"no_vigente"`, `"no_cumplida"`, `"ya_reclamada"` o null.
- `reclamarMision({ id }) → { monedas: number; vidas: number; premio: Premio }` — transacción: lee contadores y cartera, `puedeReclamar`, suma a la cartera, `anotarMovimiento(tx, id, premio.monedas, "Misión: " + texto)` si hay monedas, agrega la clave a `reclamadas`.

- [ ] Pruebas de `puedeReclamar`: no vigente, no cumplida, ya reclamada (doble toque), y null cuando se puede.
- [ ] FAIL → implementar → PASS → `npx tsc --noEmit -p .` → commit `feat: missions list and claiming`.

### Task 5: Pantalla de Misiones en la web

**Files:** Create `web/src/ui/misionesArcade.ts`, `web/src/ui/misionesArcade.test.ts`; Modify `web/src/acciones.ts`, `web/src/ui/tiendaArcade.ts` (barra :561), `web/src/ui/arcade.ts`, `web/src/main.ts`, `web/src/estilos.css`.

**Interfaces — Consumes:** Task 4. **Produces:** `htmlMisiones(): string`, `_ponerMisiones(m: MisMisiones | null)`, `abrirMisiones(api)`, `ApiMisiones { cargar(): Promise<MisMisiones>; reclamar(id): Promise<{ premio }> }`; botón `<button class="ar-barra-boton ar-misiones-boton" data-misiones-abrir>` arriba de TIENDA con clase `con-premio` si `porReclamar > 0`.

- [ ] Pruebas: secciones "HOY" y "ESTA SEMANA" con los textos; barra de avance con `style="--avance:60%"` para 3/5; cumplida sin reclamar → `data-misiones="reclamar" data-id=…`; reclamada → "Reclamada" sin botón; premio "1 vida" / "1 moneda" / "2 monedas"; el botón de la barra con `con-premio` cuando hay por reclamar.
- [ ] FAIL → implementar (pantalla completa como Robos, flecha atrás; al reclamar, `mostrarAnimacionMonedas` tipo "recibiste" con el premio y recarga de la cartera) → PASS → commit `feat: Arcade missions screen`.

### Task 6: Aviso de avance (3 s, sin interrumpir)

**Files:** Create `web/src/ui/avisoMisiones.ts`, `web/src/ui/avisoMisiones.test.ts`; Modify `web/src/ui/avisoGloton.ts` o `web/src/main.ts` (los 5 `guardar:` de :1001-1013 y el robo), `web/src/estilos.css`.

**Interfaces — Produces:** `textoAviso(a: Avance): string` ("Juega 8 partidas · 4/8" o "¡Misión cumplida! Juega 8 partidas"), `avisarMisiones(avances: Avance[]): void` — cola, uno cada ~3 s, `.aviso-mision` fijo arriba a la derecha con `pointer-events: none`.

- [ ] Pruebas de `textoAviso` (en curso y cumplida) y de la cola (dos avances → dos avisos en orden, con temporizador falso de Vitest).
- [ ] FAIL → implementar → PASS → `cd web && npx vitest run` (solo la de Pesa Run conocida como inestable) → `npm run build` → commit `feat: mission progress toast`.

### Task 7: Publicar

- [ ] Revisión final independiente de todo el cambio; arreglar lo crítico o importante con su prueba.
- [ ] Push a main y `npx firebase deploy --only functions:guardarPartidaDiscos,functions:guardarPartidaKettlebell,functions:guardarPartidaBoxJump,functions:guardarPartidaPesaRun,functions:guardarPartidaTurboShake,functions:intentarRobo,functions:misMisiones,functions:reclamarMision,hosting` (con autorización del entrenador).
