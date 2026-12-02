# Mi rutina (web del cliente)

## Contexto y objetivo

Hoy el cliente ve la rutina que el entrenador le asignó desde la app, pero no puede cambiarla.
**Mi rutina** es una ventana nueva en el menú ☰, justo **arriba de Estadísticas**, donde:

1. Ve su rutina actual completa (días y ejercicios).
2. Contesta un cuestionario corto (objetivo, experiencia, días por semana…) y recibe una
   **recomendación** de un catálogo de rutinas que prepara el entrenador.
3. Puede **cambiarse** a otra rutina del catálogo o **armar su propia rutina** eligiendo cada
   día y cada ejercicio del banco.

**Decisiones tomadas (entrenador, 2026-12-02):**

- **La app del entrenador no se toca.** El entrenador no ve nada de esto; solo le llegan las
  notificaciones cuando alguien cambia o modifica su rutina.
- **El catálogo de rutinas recomendadas lo carga el desarrollador:** el entrenador las manda
  (días, ejercicios, series, reps y sus datos) y se guardan en archivos del repo que un script
  sube a Firestore, igual que el banco de ejercicios. No depende de las plantillas de la app.
- **El cambio se aplica al instante**, sin aprobación, y **no hay límite de cambios.**
- **Cambiar de rutina no regresa al Día 1.** El día del ciclo se conserva.
- **Casilla por rutina "Reiniciar los lunes al Día 1"**, que elige el cliente cada vez que
  escoge o arma una rutina. Es el `reinicioSemanal` que ya existe en `Rutina`.
- **No puede editar las rutinas del catálogo** ni las plantillas del entrenador.
- **"Armar la mía" siempre empieza desde cero.** Las rutinas propias son solo una lista de
  ejercicios por día, sin variaciones.
- **Se guarda la rutina anterior** y hay un botón para regresar a ella.
- **El entrenador no ve las respuestas del cuestionario.**
- **Diseños elegidos** (canvas "Mi rutina — diseños", 2026-12-02):
  - Mi rutina: **A**, días plegables.
  - Cuestionario: **A**, una pregunta por pantalla, con **tarjetas grandes de 2 en 2** y una
    **imagen que cubre la tarjeta** con el texto de la respuesta encima.
  - Recomendación: **A**, tarjeta principal con el porqué y hasta 2 alternativas.
  - Confirmaciones: hoja "¿Usar esta rutina?" y diálogo "¿Regresar a…?".
  - Armar la mía: **B**, todos los días a la vista, con los ejercicios **en pequeño con su
    GIF, como en el resumen al terminar una sesión** (`listaEjerciciosResumen`,
    `.resumen-ej`), y la hoja del banco para agregar.

## Lo que ya existe y se reutiliza

| Pieza | Dónde | Para qué |
|---|---|---|
| Registro de ventanas | `web/src/ventanas.ts` (`VENTANAS`) | Agregar `miRutina` antes de `estadisticas` lo pone en el menú |
| Rutina embebida | `cliente.rutinaAsignada` (`web/src/datos.ts`) | Lo que leen Inicio, Registro, avance de día, Resumen mensual y la app. Mi rutina escribe aquí y nada más cambia |
| Plantilla vs. propia | `cliente.plantillaOrigenId` | Con valor sigue una plantilla de la app; vacío es propia |
| Reinicio semanal | `Rutina.reinicioSemanal`, `web/src/dia.ts`, `RutinaProgressCalculator.kt` | La casilla del lunes ya funciona en la web y en la app |
| Banco de ejercicios | `EjercicioBanco`, `buscarEjercicio.ts`, `configGrupos`, `cargarBancoEjercicios.mjs` | Elegir ejercicios con GIF; modelo para el script del catálogo |
| Filas con GIF | `listaEjerciciosResumen` en `web/src/ui/registro.ts` | Los ejercicios en pequeño de "Armar la mía" |
| Push al entrenador | `functions/src/avisarFalta.ts` (`TEMA_ENTRENADOR`) | Mismo patrón para avisar el cambio |

## Experiencia

### Mi rutina (lo que ve al entrar)

- Tarjeta con el nombre, "Rutina del coach" o "Rutina propia", y la casilla
  **"Reiniciar los lunes al Día 1"** (se cambia aquí mismo; cuenta como modificación).
- Sus días plegables, con GIF y series × reps; el de hoy abierto.
- Abajo: **Buscar otra rutina**, **Armar la mía** (o **Editar** si ya es propia) y, si hay
  anterior, **"Regresar a <nombre>"**.

### Cuestionario (una pregunta por pantalla)

Barra de avance "Pregunta N de 6", atrás y cerrar. Cada respuesta es una tarjeta grande con
**imagen de fondo que la cubre** y el texto abajo sobre un velo oscuro; 2 por fila (si sobra
una, ocupa el renglón entero). La elegida lleva borde del color de su paleta y una palomita.

1. ¿Cuál es tu objetivo? Bajar grasa · Ganar músculo · Fuerza · Tonificar · Salud general
2. ¿Cuánto llevas entrenando? Apenas empiezo · Menos de 6 meses · 6 a 24 meses · Más de 2 años
3. ¿Cuántos días a la semana vienes? 2 · 3 · 4 · 5 · 6
4. ¿Cuánto tiempo tienes por sesión? 45 · 60 · 90 min
5. ¿Qué zona te interesa más? Pierna y glúteo · Tren superior · Todo parejo
6. ¿Alguna molestia? Rodilla · Hombro · Espalda baja · Ninguna (varias)

**Imágenes:** 24 en total (una por respuesta), en `web/public/cuestionario/<pregunta>-<respuesta>.webp`,
cuadradas, ≤ 60 KB. Mientras no estén, la tarjeta usa un color sólido distinto por respuesta.

Sexo, peso y edad ya están en su perfil; no se preguntan. Las respuestas se guardan **solo en
su navegador** (`localStorage`) para prellenar la próxima vez; no van a Firestore.

### Recomendación

- "Te recomendamos **<nombre>**", descripción, nivel · días · minutos, 3 líneas de por qué,
  sus días con el número de ejercicios y **Usar esta rutina**.
- "También te puede servir": hasta 2 alternativas con **Ver**.
- Sin ninguna compatible: "Aún no hay una rutina para eso. Puedes armar la tuya."

### Confirmaciones

- **Usar esta rutina** (hoja inferior): casilla del lunes, "Sigues en el día en el que vas",
  "Tu rutina actual queda guardada y puedes regresar a ella", "Le avisaremos a tu coach".
- **Regresar a la anterior** (diálogo): ahora ↔ regresas a; al terminar, aviso "Listo, ahora
  sigues <nombre>".

### Armar la mía (todos los días a la vista)

- Título con el nombre de la rutina. Cada día es una tarjeta con su número, nombre, **Editar**,
  y sus ejercicios en filas pequeñas con GIF, nombre y "4 series × 8 reps".
- Día sin ejercicios: borde ámbar y "Este día todavía no tiene ejercicios", con
  **Agregar ejercicio**.
- **Agregar otro día**; abajo la casilla del lunes y **Guardar rutina**.
- **Agregar ejercicio** abre la hoja del banco: buscador, filtro por grupo, cuadros con GIF y
  selección múltiple ("Agregar 3 ejercicios"). Series y reps por defecto 4 × 10; se cambian en
  **Editar**, donde también se reordena y se quita.
- Siempre empieza vacía. Avisos suaves, no bloqueantes: día sin ejercicios, más de 12 en un día.

## Datos

### Catálogo de rutinas recomendadas

Un archivo por rutina en `docs/rutinas-recomendadas/<id>.json`:

```jsonc
{
  "id": "gluteo-4-dias",
  "nombre": "Glúteo 4 días",
  "descripcion": "Enfocada en pierna y glúteo, con un día de tren superior.",
  "objetivos": ["musculo", "tonificar"],        // grasa | musculo | fuerza | tonificar | salud
  "nivel": "intermedio",                         // principiante | intermedio | avanzado
  "zona": "pierna",                              // pierna | superior | parejo
  "evita": ["rodilla"],                          // rodilla | hombro | espalda
  "minutos": 60,
  "reinicioSemanal": true,                       // cómo llega marcada la casilla
  "dias": [
    { "nombreDia": "Pierna y glúteo",
      "ejercicios": [ { "nombre": "Hip thrust", "series": 4, "repeticiones": "10-12", "pesoONota": "" } ] }
  ]
}
```

`functions/scripts/cargarRutinasRecomendadas.mjs` (como `cargarBancoEjercicios.mjs`):

- Valida cada archivo y que **cada ejercicio exista en el banco** (por nombre o alias, con
  `buscarEjercicio`), para que todos tengan GIF. Si uno no existe, falla y dice cuál.
- Escribe `rutinasRecomendadas/{id}`. Un archivo borrado → su documento se borra.
- Actualiza a quienes siguen esa rutina (ver "Quién sigue una rutina del catálogo") con la
  versión nueva, **conservando su `reinicioSemanal`** y sin tocar su día.

Reglas: cualquier cliente con sesión puede **leer** `rutinasRecomendadas`; nadie escribe desde
la web ni la app (solo el script, con credenciales de administrador).

Los días por semana salen de `dias.length`.

### Recomendación (`web/src/recomendarRutina.ts`, función pura con pruebas)

1. Descarta las que tengan en `evita` alguna molestia marcada.
2. Descarta las de más días de los que puede venir.
3. Puntaje: objetivo coincide +3, nivel coincide +2 (uno de distancia +1), zona coincide +2,
   días exactos +2, minutos ≤ los suyos +1.
4. Orden por puntaje; empate → la de más días. Devuelve la mejor y hasta 2 alternativas, cada
   una con sus razones (para las 3 líneas de "por qué").

### Quién sigue una rutina del catálogo

Al elegir una del catálogo se escribe `rutinaAsignada` = copia con `id` = id del catálogo,
`plantillaOrigenId = ""` y el campo nuevo `rutinaRecomendadaId = <id>`.

`plantillaOrigenId` vacío hace que la app la trate como rutina propia: `propagarASeguidoras`
(app) nunca la toca, y por eso no hace falta cambiar la app. Se considera "del catálogo" solo
si `rutinaRecomendadaId` coincide con `rutinaAsignada.id`; si el entrenador le asigna otra
cosa desde la app, ya no coincide y la web deja de mostrarla como del coach.

### Escritura: Cloud Functions

El cliente no escribe su documento directo. Funciones callable nuevas:

- **`elegirRutina({ recomendadaId, reinicioSemanal })`**: lee `rutinasRecomendadas/{id}`,
  escribe la copia como arriba. Conserva `pesoPorEjercicio`.
- **`guardarRutinaPropia({ rutina })`**: valida forma y tamaños (1–7 días, ≤ 20 ejercicios por
  día, textos ≤ 60 caracteres, series 1–10, **sin `variaciones`**), escribe `rutinaAsignada`
  con id `propia-<n>`, `plantillaOrigenId = ""` y borra `rutinaRecomendadaId`.
- **`cambiarReinicioSemanal({ valor })`**: solo la casilla, sobre la rutina que tenga.
- **`volverARutinaAnterior()`**: intercambia `rutinaAsignada` ↔ `rutinaAnterior`.

Ninguna toca el día del ciclo (`diaActualIndex`, `diaAnclaFecha`, `ultimoDia*`).

### La casilla del lunes con una plantilla de la app

Si el cliente sigue una **plantilla de la app** (`plantillaOrigenId` con valor) y cambia la
casilla en Mi rutina, cuando el entrenador edite esa plantilla `propagarASeguidoras` le pisaría
la elección con la de la plantilla. Como la app no se toca, lo resuelve un trigger:

- `cambiarReinicioSemanal` guarda también `reinicioSemanalElegido: boolean` en el cliente.
- **`respetarReinicioSemanal`** (`onDocumentUpdated("clientes/{id}")`): si
  `reinicioSemanalElegido` existe y difiere de `rutinaAsignada.reinicioSemanal`, lo vuelve a
  poner. Solo escribe cuando difieren, así que no se repite en bucle.
- Elegir del catálogo, armar la propia o regresar a la anterior actualizan
  `reinicioSemanalElegido` con lo que se marcó en ese momento.

### Rutina anterior

```ts
rutinaAnterior?: { rutina: Rutina; plantillaOrigenId: string; rutinaRecomendadaId?: string } | null;
```

- `elegirRutina` y `guardarRutinaPropia`, **cuando cambian a otra rutina**, guardan la actual
  en `rutinaAnterior` antes de escribir la nueva. Editar la propia o cambiar solo la casilla
  **no** la toca.
- Solo se guarda **una** anterior (la inmediata).
- `volverARutinaAnterior` intercambia las dos, así que se puede ir y regresar. Si la anterior
  era del catálogo y sigue existiendo, se restaura con su versión **actual**; si era una
  plantilla de la app, se restaura con `plantillaOrigenId` y la app la vuelve a tratar como
  seguidora. En ambos casos se conserva la casilla que tenía.
- No toca el día del ciclo.

### Notificaciones al entrenador

Después de escribir, cada función manda el push a `TEMA_ENTRENADOR` (con `try/catch`, como
`notificarAlEntrenador` en `avisarFalta.ts`: si el push falla, el cambio queda guardado igual).
Un push por cada **Guardar** / **Usar esta rutina** / **Regresar**, nunca por cada tecla.

- Catálogo: **"Ana cambió de rutina"** · "Ahora sigue Glúteo 4 días."
- Propia nueva: **"Ana armó su propia rutina"** · "Pierna, Empuje, Jalón · 3 días."
- Edición de la propia o de la casilla: **"Ana modificó su rutina"** · "Mi rutina de 4 días."
- Regreso: **"Ana regresó a su rutina anterior"** · "Ahora sigue Fuerza 3 días."

Textos aprobados por el entrenador (2026-12-02). Nada más llega a la app.

## El día del ciclo al cambiar

No se regresa al Día 1. Se conserva el número de día; si la rutina nueva tiene menos días,
`interpretar` ya acota el índice, así que cae en un día válido. Con "Reiniciar los lunes al
Día 1", el lunes siguiente arranca en el Día 1.

## Fases

1. **Catálogo:** formato de los archivos, `cargarRutinasRecomendadas.mjs` con validación contra
   el banco, reglas de `rutinasRecomendadas`. Se carga con las rutinas que mande el entrenador.
2. **Web + functions:** ventana Mi rutina, cuestionario (con colores sólidos hasta tener las
   imágenes), `recomendarRutina.ts`, confirmaciones, `elegirRutina`, `cambiarReinicioSemanal`,
   `volverARutinaAnterior`, `respetarReinicioSemanal` y los push.
3. **Web + functions:** Armar la mía con la hoja del banco y `guardarRutinaPropia` con push.

La app del entrenador no cambia en ninguna fase.
