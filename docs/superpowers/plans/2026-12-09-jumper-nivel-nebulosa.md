# Jumper: nivel 9 Nebulosa - Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Desde los 400 m, Jumper entra al nivel 9 "Nebulosa", con su fondo y sus plataformas, sin cambiar la dificultad.

**Architecture:** La lógica (`web/src/boxJump.ts`) gana un nivel *mostrado* separado del piso de dificultad (`piso()` no se toca). La UI (`web/src/ui/boxJump.ts`) usa ese nivel para el marcador y la pantalla final, y suma un cielo, nubes de gas y una plataforma de cristal para la altura >= 400 m.

**Tech Stack:** TypeScript, Canvas 2D, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-09-jumper-nivel-nebulosa-design.md`

## Global Constraints

- Empieza exactamente a los 400 m (4000 unidades de altura). Nombre exacto: "Nebulosa". Marcador: "Nivel 9 · Nebulosa".
- La dificultad no cambia: `piso()`, `separacion`, `anchoCajon`, `probMovil`, `probEspuma` y la fórmula `extra` quedan igual.
- Sin emojis en textos. Estilo plano como los otros niveles; nada de `shadowBlur` (caro en Safari).
- Comentarios en español, con el formato del archivo ("(entrenador, 2026-12-09)").

## Review Focus

- Caer entre 320 y 399 m: la pantalla final debe seguir diciendo "Nivel 8, Galaxia" (no 9).
- Revivir (vida extra) pasando los 400 m: el marcador no debe volver a "subir" ni vibrar de nuevo.
- La transición de color Galaxia -> Nebulosa ocurre justo antes de 400 m, no en otro tramo de 40 m (Galaxia ahora dura 280-400 m).
- Plataformas a 399.9 m se pintan como Galaxia (roca violeta) y a 400 m como cristal.
- Los resortes, la moneda y los pedazos de espuma rota se ven sobre la plataforma de cristal igual que en las otras.

---

### Task 1: Nivel mostrado en la lógica

**Files:**
- Modify: `web/src/boxJump.ts` (junto a `ETAPAS` y `piso`)
- Test: `web/src/boxJump.test.ts`

**Interfaces:**
- Produces: `ETAPAS` con 9 nombres (el 9 es `"Nebulosa"`); `export const METROS_NEBULOSA = 400`; `export function nivelMostrado(metros: number): number` (9 si `metros >= METROS_NEBULOSA`, si no `piso(metros)`).

- [ ] **Step 1: Test que falla**

```ts
it("desde los 400 m el nivel mostrado es el 9, Nebulosa; la dificultad sigue en el piso 8", () => {
  expect(nivelMostrado(399)).toBe(8);
  expect(nivelMostrado(400)).toBe(9);
  expect(nivelMostrado(5000)).toBe(9);
  expect(nivelMostrado(87)).toBe(piso(87));
  expect(ETAPAS[nivelMostrado(400) - 1]).toBe("Nebulosa");
  expect(piso(400)).toBe(8);
});
```

- [ ] **Step 2:** `npx vitest run src/boxJump.test.ts` en `web/`: falla (no existe `nivelMostrado`).
- [ ] **Step 3:** Agregar `"Nebulosa"` al final de `ETAPAS`, `METROS_NEBULOSA` y `nivelMostrado`.
- [ ] **Step 4:** Mismo comando: pasa.

### Task 2: UI - marcador, fondo y plataformas

**Files:**
- Modify: `web/src/ui/boxJump.ts`
- Test: `web/src/ui/boxJump.test.ts`

**Interfaces:**
- Consumes: `nivelMostrado`, `METROS_NEBULOSA`, `ETAPAS` de Task 1.

- [ ] **Step 1: Test que falla** (en el `describe` existente)

```ts
it("al caer pasando los 400 m dice Nivel 9, Nebulosa", () => {
  expect(htmlCapaBoxJump("fin", 412, "nada", false, 9)).toContain("Nivel 9, Nebulosa");
});
```

- [ ] **Step 2:** `npx vitest run src/ui/boxJump.test.ts`: falla.
- [ ] **Step 3: Marcador y pantalla final.** Cambiar `piso(m)` por `nivelMostrado(m)` en la llamada a `htmlCapaBoxJump` (línea ~157) y en `const p = piso(metros(salto))` (línea ~335). Quitar `piso` del import si queda sin uso.
- [ ] **Step 4: Cielo.** Agregar a `CIELOS` el par Nebulosa `["#06202a", "#5a2a6e"]` (azul petróleo oscuro arriba, morado rosado abajo). En `etapaDe(cam)`: si la altura de la cámara (+60, como hoy) en unidades es < 4000, el resultado se limita a 7 salvo en los últimos 14 m antes de 4000 (35 % de 40 m), donde va de 7 a 8; desde 4000, 8. Debajo de los 320 m el cálculo queda como está.
- [ ] **Step 5: Nubes de gas.** En `pintarViaje`, con `a = clamp(etapa - 7, 0, 1)`: 4 gradientes radiales grandes (radio 0.5-0.8 de `W`), alternando turquesa `rgba(80, 230, 220, 0.22)` y rosa `rgba(255, 110, 190, 0.2)` multiplicados por `a`, que se desplazan lento con `t` (seno, amplitud ~0.08 de `W`) y con la cámara (paralaje 0.05, como las estrellas, con `mod` para repetirse). Pintarlas antes de las estrellas para que queden detrás.
- [ ] **Step 6: Plataformas.** `nivelDePlataforma(h)` devuelve 8 cuando `h >= METROS_NEBULOSA * UNIDADES_POR_METRO`, y si no `Math.min(7, ...)` del cálculo actual (Galaxia hasta 399 m). Nueva `plataformaCristal(c, cj, x, y, w, e)`: hexágono alargado turquesa claro `#9ff3f0` con faceta de arriba `#e6fffd` y una faceta oscura `#4fbfd0` abajo, dos líneas finas blancas de brillo; si `cj.tipo === "espuma"`, todo con `globalAlpha` 0.5. En `pintarPlataforma`: `nivel >= 8` usa `plataformaCristal`; `plataformaRoca` se queda para 3-7.
- [ ] **Step 7:** `npx vitest run` y `npx tsc --noEmit -p .` en `web/`: todo pasa.
- [ ] **Step 8: Ver que se ve bien.** Con `npm run dev`, empezar en una altura alta (temporalmente, sin commitear) y mirar 380-420 m: mezcla de cielo, nubes de gas, plataformas de cristal, resorte y moneda encima.
- [ ] **Step 9: Commit** de `web/src/boxJump.ts`, `web/src/boxJump.test.ts`, `web/src/ui/boxJump.ts`, `web/src/ui/boxJump.test.ts`, la spec y este plan.
