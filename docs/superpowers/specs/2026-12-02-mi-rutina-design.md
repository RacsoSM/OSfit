# Mi rutina (web del cliente)

## Contexto y objetivo

Hoy el cliente ve la rutina que el entrenador le asignó desde la app, pero no puede cambiarla.
**Mi rutina** es una ventana nueva en el menú ☰, justo **arriba de Estadísticas**, donde:

1. Ve su rutina actual completa (días y ejercicios).
2. Contesta un cuestionario corto (objetivo, experiencia, días por semana…) y recibe una
   **recomendación** entre las plantillas que hace el entrenador.
3. Puede **cambiarse** a otra plantilla del entrenador o **armar su propia rutina** eligiendo
   cada día y cada ejercicio del banco.

Las rutinas recomendables las escribe el entrenador en la app, como hoy.

**Decisiones tomadas (entrenador, 2026-12-02):**

- **El cambio se aplica al instante**, sin aprobación del entrenador.
- **No hay límite de cambios.**
- **Cambiar de rutina no regresa al Día 1.** El día del ciclo se conserva (ver "El día del
  ciclo al cambiar").
- **Casilla por rutina "Reiniciar los lunes al Día 1"**, que elige el cliente cada vez que
  escoge o arma una rutina. Es el `reinicioSemanal` que ya existe en `Rutina`.
- **No puede editar las plantillas del entrenador.** Puede tomarlas tal cual o armar una propia.
- **"Armar la mía" siempre empieza desde cero**, nunca de una copia de una plantilla.
- **Las rutinas propias son solo una lista de ejercicios por día**, sin variaciones.
- **Se guarda la rutina anterior** y hay un botón para regresar a ella.
- **El entrenador no ve las respuestas del cuestionario.**
- **Cada vez que alguien cambia o modifica su rutina, le llega un push al entrenador.**

## Lo que ya existe y se reutiliza

| Pieza | Dónde | Para qué |
|---|---|---|
| Registro de ventanas | `web/src/ventanas.ts` (`VENTANAS`) | Agregar `miRutina` antes de `estadisticas` lo pone en el menú |
| Rutina embebida | `cliente.rutinaAsignada` (`web/src/datos.ts`) | Lo que leen Inicio, Registro, avance de día y Resumen mensual. Mi rutina escribe aquí y nada más cambia |
| Plantilla vs. propia | `cliente.plantillaOrigenId` | Con valor sigue una plantilla; vacío es propia (spec `2026-09-15-rutinas-en-la-web`) |
| Reinicio semanal | `Rutina.reinicioSemanal`, `web/src/dia.ts` (`interpretar`), `RutinaProgressCalculator.kt` | La casilla del lunes ya funciona de punta a punta |
| Banco de ejercicios | `EjercicioBanco`, `buscarEjercicio.ts`, `configGrupos` | Elegir ejercicios con GIF y por grupo al armar la propia |
| Push al entrenador | `functions/src/avisarFalta.ts` (`TEMA_ENTRENADOR`) | Mismo patrón para avisar el cambio |

## Experiencia

### Estado A: ya tiene rutina (lo que ve al entrar)

- Encabezado: nombre de la rutina, "Plantilla del coach" o "Rutina propia", y la casilla
  **"Reiniciar los lunes al Día 1"** (se puede cambiar aquí mismo; cuenta como modificación).
- Sus días plegables, con GIF y series × reps de cada ejercicio.
- Botones: **Buscar otra rutina** (cuestionario), **Armar la mía** y, si es propia, **Editar**.
- Si hay rutina anterior: **"Regresar a <nombre de la anterior>"**, con confirmación.

### Estado B: cuestionario (una pregunta por pantalla, botones grandes)

1. 🎯 ¿Cuál es tu objetivo? Bajar grasa · Ganar músculo · Fuerza · Tonificar · Salud general
2. ⏳ ¿Cuánto llevas entrenando? Empiezo · < 6 meses · 6 a 24 meses · > 2 años
3. 📅 ¿Cuántos días a la semana vienes? 2 · 3 · 4 · 5 · 6
4. ⏱️ ¿Cuánto tiempo tienes por sesión? 45 · 60 · 90 min
5. 🦵 ¿Qué zona te interesa más? Pierna y glúteo · Tren superior · Todo parejo
6. 🩹 ¿Alguna molestia? Rodilla · Hombro · Espalda baja · Ninguna (varias)

Sexo, peso y edad ya están en su perfil; no se preguntan.

Las respuestas **se guardan solo en su navegador** (`localStorage`) para prellenar el
cuestionario la próxima vez. No van a Firestore, así que el entrenador no las ve.

### Estado C: recomendación

- Tarjeta principal: "Te recomendamos **Glúteo 4 días · Intermedio**", una línea de por qué
  ("4 días, ganar músculo, sin carga de rodilla"), vista previa de los días.
- Hasta 2 alternativas debajo.
- Al elegir: confirmación con la casilla **"Reiniciar los lunes al Día 1"** y el botón
  **"Usar esta rutina"**.
- Si no hay ninguna plantilla compatible: "Aún no hay una rutina para eso. Puedes armar la tuya."

### Estado D: armar / editar la propia

1. Nombre de la rutina y cuántos días.
2. Por día: nombre ("Pierna", "Empuje"…) y **+ Agregar ejercicio**, que abre el banco filtrado
   por grupo, con buscador y GIF. Series y reps con valores por defecto (4 × 10–12); peso/nota
   opcional. Reordenar y quitar.
3. Avisos suaves, no bloqueantes: día sin ejercicios, más de 12 ejercicios en un día.
4. Casilla **"Reiniciar los lunes al Día 1"** y **Guardar**.

Siempre empieza vacía (nunca de una copia de plantilla). Las rutinas propias no tienen
variaciones (`variaciones`): solo `ejercicios`; `guardarRutinaPropia` rechaza `variaciones`.

## Datos

### Plantillas visibles para clientes

En `rutinas/{id}` se agregan campos que el entrenador llena desde el editor de la app:

```ts
visibleClientes?: boolean;          // la casilla "Mostrar en Mi rutina"
descripcion?: string;               // una línea para la tarjeta
etiquetas?: {
  objetivos: ("grasa" | "musculo" | "fuerza" | "tonificar" | "salud")[];
  nivel: "principiante" | "intermedio" | "avanzado";
  zona: "pierna" | "superior" | "parejo";
  evita: ("rodilla" | "hombro" | "espalda")[];   // no se recomienda a quien tenga esa molestia
  minutos?: number;                              // duración aproximada
};
```

Los días por semana salen de `dias.length`; no se guardan aparte.

Reglas: el cliente puede **leer** las plantillas con `visibleClientes == true` (la consulta de
la web filtra por ese campo). Escribir sigue siendo solo del entrenador.

```
match /rutinas/{doc} {
  allow read: if esEntrenador() || (esCliente() && resource.data.visibleClientes == true);
  allow write: if esEntrenador();
}
```

### Recomendación (`web/src/recomendarRutina.ts`, función pura con pruebas)

1. Descarta las que tengan en `evita` alguna molestia marcada.
2. Descarta las de más días de los que puede venir.
3. Puntaje: objetivo coincide +3, nivel coincide +2 (uno de distancia +1), zona coincide +2,
   días exactos +2, minutos ≤ los suyos +1.
4. Orden por puntaje; empate → la de más días. Devuelve la mejor y hasta 2 alternativas.

El entrenador ajusta qué se recomienda solo con las etiquetas, sin tocar código.

### Escritura: Cloud Functions

El cliente no escribe su documento directo (como `cambiarDia`, `guardarPeso`). Dos funciones
callable nuevas:

- **`elegirRutina({ plantillaId, reinicioSemanal })`**: verifica que la plantilla exista y sea
  `visibleClientes`; escribe `rutinaAsignada` = copia de la plantilla con el `reinicioSemanal`
  del cliente y `plantillaOrigenId = plantillaId`. Conserva `pesoPorEjercicio`.
- **`guardarRutinaPropia({ rutina })`**: valida forma y tamaños (1–7 días, ≤ 20 ejercicios por
  día, textos ≤ 60 caracteres, series 1–10), escribe `rutinaAsignada` con id nuevo y
  `plantillaOrigenId = ""`. También la usa la casilla del lunes cuando la rutina es propia.
- **`volverARutinaAnterior()`**: intercambia `rutinaAsignada` ↔ `rutinaAnterior` (ver
  "Rutina anterior").
- Cambiar solo la casilla con una plantilla: **`elegirRutina`** con la misma plantilla.

Ninguna de las dos toca el día del ciclo (`diaActualIndex`, `diaAnclaFecha`, `ultimoDia*`).

Después de escribir, cada función manda el push al entrenador (con `try/catch`, como
`notificarAlEntrenador` en `avisarFalta.ts`: si el push falla, el cambio queda guardado igual):

- Cambio de plantilla: **"Ana cambió de rutina"** · "Ahora sigue Glúteo 4 días."
- Rutina propia nueva: **"Ana armó su propia rutina"** · "Pierna/Empuje/Jalón, 3 días."
- Edición de la propia o de la casilla: **"Ana modificó su rutina"** · "Mi rutina de 4 días."
- Regreso: **"Ana regresó a su rutina anterior"** · "Ahora sigue Glúteo 4 días."

Textos aprobados por el entrenador (2026-12-02).

### Rutina anterior

Campo nuevo en el cliente:

```ts
rutinaAnterior?: { rutina: Rutina; plantillaOrigenId: string } | null;
```

- `elegirRutina` y `guardarRutinaPropia`, **cuando cambian a otra rutina** (otra plantilla o
  una propia nueva), guardan la actual en `rutinaAnterior` antes de escribir la nueva. Editar
  la propia o cambiar solo la casilla del lunes **no** la toca: es la misma rutina.
- Solo se guarda **una** anterior (la inmediata).
- `volverARutinaAnterior` intercambia las dos, así que se puede ir y regresar. Si la anterior
  era una plantilla que todavía existe y es `visibleClientes`, se restaura con la versión
  **actual** de la plantilla (conservando su `reinicioSemanal`). Si ya no existe o se ocultó, se
  restaura la copia guardada como **propia** (`plantillaOrigenId = ""`), para que no siga una
  plantilla que el entrenador retiró.
- No toca el día del ciclo.
- `propagarASeguidoras` no toca `rutinaAnterior`; la anterior se actualiza al regresar.

Un push por cada **Guardar** / **Usar esta rutina**, nunca por cada tecla.

## El día del ciclo al cambiar

No se regresa al Día 1. Se conserva el número de día en el que va; si la rutina nueva tiene
menos días, `interpretar` ya acota el índice (`acotado`), así que cae en un día válido. Si eligió
"Reiniciar los lunes al Día 1", el lunes siguiente arranca en el Día 1 como hoy.

## ⚠️ Riesgo encontrado: la propagación de plantillas pisa la casilla

`RutinaRepository.propagarASeguidoras` (app) copia la plantilla **entera** a cada cliente que
la sigue cuando el entrenador la edita. Eso incluye el `reinicioSemanal` de la plantilla, así
que **borraría la elección del cliente**.

Arreglo: al propagar, conservar el `reinicioSemanal` que cada cliente ya tenía en su
`rutinaAsignada` (los documentos ya se leen en esa misma función; se escribe
`rutina.copy(reinicioSemanal = actualDelCliente)` por documento). Lo mismo en `asignarRutina`
si el entrenador reasigna la misma plantilla. Con prueba en `RutinaRepository`.

## Cambios en la app del entrenador

- Editor de rutinas: casilla **"Mostrar en Mi rutina"**, campo de descripción y selector de
  etiquetas (objetivos, nivel, zona, molestias a evitar, minutos).
- `propagarASeguidoras` / `asignarRutina`: respetar el `reinicioSemanal` de cada cliente.
- Nada nuevo en la ficha del cliente: el entrenador ya ve su rutina como hoy y le llega el push.

## Fases

1. **App:** etiquetas + "Mostrar en Mi rutina" en el editor; arreglo de la propagación; reglas
   de `rutinas`.
2. **Web + functions:** ventana Mi rutina (estado A), cuestionario, `recomendarRutina.ts`,
   `elegirRutina`, rutina anterior y `volverARutinaAnterior`, con push.
3. **Web + functions:** editor de rutina propia sobre el banco, `guardarRutinaPropia` con push.
