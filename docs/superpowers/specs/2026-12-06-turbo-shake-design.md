# Turbo Shake — Juego estilo Jetpack Joyride para el Arcade

**Fecha:** 2026-12-06  
**Rama:** `feat/arcade-jetpack`

## Qué es

Quinto minijuego del Arcade de OSfit (`ventana: "turboshake"`, tarjeta neón morada en `arcade.ts`). Es un *auto-runner* lateral de un solo botón (mantener presionado para propulsar hacia arriba, soltar para caer por gravedad) donde la mancuerna con patitas carga un termo de pre-entreno como jetpack a través de un pasillo que va cambiando de estilo visual conforme sube la puntuación.

## Mecánicas principales

- **Control único:** mantener el dedo en la pantalla, clic izquierdo o `Espacio` / `Flecha arriba` enciende el propulsor; soltar deja caer por gravedad. En el piso corre sobre sus patitas; en el techo y el piso rebota/se desliza dentro de los límites del pasillo.
- **Puntuación:** `1 punto` por metro recorrido + `5 puntos` por cada scoop de proteína recogido (al igual que *Correle pa*).
- **Obstáculos:**
  - **Rayos / Bandas electrificadas:** segmentos horizontales, verticales o diagonales con postes en sus extremos; a partir del nivel 2 algunos rotan suavemente.
  - **Discos voladores (misiles):** muestran una alerta parpadeante (`!`) en el borde derecho a la altura de la fila antes de salir disparados hacia la izquierda.
- **Coleccionables (Scoops):** aparecen en hileras con formas (arcos, líneas, escaleras, ondas).
- **Vehículos / Power-ups (cápsulas flotantes con icono):**
  - **Bici Voladora (`bici`):** da **1 golpe de escudo** extra y vuela más estable; si chocas montado en ella, la bici se destruye y quedas con breve invulnerabilidad sin perder la partida.
  - **Imán de Scoops (`iman`):** atrae automáticamente los scoops cercanos durante ~9 segundos.
- **Revivir (`vidasJuego.ts`):** hasta 3 revividas por partida usando Siesta del Pug, vidas guardadas o monedas. Al revivir, limpia los obstáculos en pantalla alrededor del jugador y da ~2 s de invulnerabilidad parpadeando.

## Progresión visual por niveles (alternancia de escenarios)

Cada **250 puntos** (o múltiplos definidos en `TRAMO_ZONA`) el escenario cambia de zona con transición suave de paleta, fondo, chorro del propulsor y detalles de obstáculos:

1. **Nivel 1 (0+ pts) · Arcade Neón ("Synth-Gym"):** pasillo nocturno morado/cian, láseres fucsia brillantes, chorro de plasma cian.
2. **Nivel 2 (250+ pts) · Forja ("Infierno del Cardio"):** vigas industriales, brasas flotando, chorro de fuego naranja-dorado y rayos incandescentes.
3. **Nivel 3 (500+ pts) · Terminal CRT ("Hack the Gym"):** monitor fósforo verde con lluvia de bits, scanlines y peligros rojo neón.
4. **Nivel 4 (750+ pts) · Cómic ("ZAP! Gym"):** fondo crema con puntos halftone, contornos negros gruesos y chispazos de historieta.
5. **Nivel 5 (1000+ pts) · Atardecer ("Estilo Alto's"):** degradado coral/lavanda con siluetas limpias y estela luminosa sedosa (y a partir de ahí sigue rotando cada nivel para partidas largas).

## Integración técnica

- **Lógica pura:** `web/src/turboShake.ts` + `web/src/turboShake.test.ts` (Vitest, sin DOM).
- **Renderizado y pantalla:** `web/src/ui/turboShakeEscena.ts` (pintado por zona/estilo) + `web/src/ui/turboShake.ts` (loop con `marcoJuego.ts` y `vidasJuego.ts`).
- **Backend:** `TURBO_SHAKE` en `functions/src/juegoDiscos.ts`, exportando `guardarPartidaTurboShake` y `tablaTurboShake` en `functions/src/index.ts`. `msMinimos = 6` (misma cota física que `PESA_RUN` por metro + scoops).
