# Mi rutina (web del cliente)

## Contexto y objetivo

Hoy el cliente ve la rutina que el entrenador le asignó desde la app, pero no puede cambiarla.
**Mi rutina** es una ventana nueva en el menú ☰, justo **arriba de Estadísticas**, donde:

1. Ve su rutina actual completa (días y ejercicios).
2. Contesta un cuestionario corto (objetivo, experiencia, días por semana…) y recibe una
   **recomendación** entre las rutinas que el entrenador arma en su app y marca para Mi rutina.
3. Puede **cambiarse** a otra de esas rutinas o **armar su propia rutina** eligiendo cada
   día y cada ejercicio del banco.

**Decisiones tomadas (entrenador, 2026-12-02):**

- **El entrenador arma las rutinas en su app** (editor de rutinas de siempre). En el mismo
  editor marca **"Mostrar en Mi rutina"** y llena sus datos para recomendarla (objetivo, nivel,
  zona, molestias, duración). Fuera de eso no ve nada de Mi rutina: ni respuestas ni pantallas;
  solo le llegan las notificaciones cuando alguien cambia o modifica su rutina.
- **El editor de rutinas de la app cambia su forma de agregar ejercicios:** en vez de escribir
  el nombre, se eligen del banco con **buscador y acomodados por grupo muscular**, igual que en
  la web (ver "Cambios en la app").
- **El cambio se aplica al instante**, sin aprobación, y **no hay límite de cambios.**
- **Cambiar de rutina no regresa al Día 1.** El día del ciclo se conserva.
- **Casilla por rutina "Reiniciar los lunes al Día 1"**, que elige el cliente cada vez que
  escoge o arma una rutina. Es el `reinicioSemanal` que ya existe en `Rutina`.
- **No puede editar las rutinas del entrenador.**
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
| Banco de ejercicios | `EjercicioBanco`, `buscarEjercicio.ts`, `configGrupos`, `cargarBancoEjercicios.mjs` | Elegir ejercicios con GIF, en la web y en el selector nuevo de la app |
| Filas con GIF | `listaEjerciciosResumen` en `web/src/ui/registro.ts` | Los ejercicios en pequeño de "Armar la mía" |
| Push al entrenador | `functions/src/avisarFalta.ts` (`TEMA_ENTRENADOR`) | Mismo patrón para avisar el cambio |

## Experiencia

### Mi rutina (lo que ve al entrar)

- Tarjeta con el nombre, "Rutina del coach" o "Rutina propia", y la casilla
  **"Reiniciar los lunes al Día 1"** (se cambia aquí mismo; cuenta como modificación).
- Sus días plegables, con GIF y series × reps; todos cerrados al entrar (2026-12-03).
- Abajo: **Conoce tu rutina ideal** (la primera vez, tarjeta llamativa arriba), **Editar
  rutina** (si tiene una), **Armar la mía** y, si hay anterior, **"Regresar a <nombre>"**.

### Cuestionario (una pregunta por pantalla)

Barra de avance "Pregunta N de 6", atrás y cerrar. Cada respuesta es una tarjeta grande con
**imagen de fondo que la cubre** y el texto abajo sobre un velo oscuro; 2 por fila (si sobra
una, ocupa el renglón entero). La elegida lleva borde del color de su paleta y una palomita.

1. ¿Cuál es tu objetivo? Bajar grasa · Ganar músculo · Fuerza · Tonificar · Salud general
2. ¿Cuánto llevas entrenando? Apenas empiezo · Menos de 6 meses · 6 a 24 meses · Más de 2 años
3. ¿Cuántos días a la semana vienes? 2 · 3 · 4 · 5 · 6
4. ¿Cuánto tiempo tienes por sesión? 45 · 60 · 90 min · 2 h o más (cuenta como sin límite)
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
- **Armar la mía** empieza vacía; **Editar rutina** empieza con la que tiene. Avisos suaves, no bloqueantes: día sin ejercicios, más de 12 en un día.
- **Editar rutina** (2026-12-03) sale para cualquier rutina, también la del coach. Cada día
  trae ↑ ↓ para cambiar su orden. Si edita la suya (id `propia-…` sin plantilla) se queda con
  su id; si edita la del coach, al guardar es una propia nueva y la del coach queda como
  anterior para regresar. Lo que no ligue con el banco (nombre o alias) no se copia y se avisa
  cuántos; las variaciones no se copian.
- Cada ejercicio viaja con su id del banco y el nombre con que venía. El servidor conserva ese
  nombre si es el del banco o uno de sus alias (el historial de pesos se guarda por nombre, y
  las rutinas del coach usan alias como "Pec fly"); si no, pone el del banco.

## Datos

### Rutinas que se muestran en Mi rutina

En `rutinas/{id}` (las plantillas de la app) se agregan campos que el entrenador llena en el
editor, en la pantalla "Mostrar en Mi rutina":

```ts
visibleClientes?: boolean;          // "Mostrar en Mi rutina"
descripcion?: string;               // una línea para la tarjeta
etiquetas?: {
  objetivos: ("grasa" | "musculo" | "fuerza" | "tonificar" | "salud")[];
  nivel: "principiante" | "intermedio" | "avanzado";
  zona: "pierna" | "superior" | "parejo";
  evita: ("rodilla" | "hombro" | "espalda")[];   // no se recomienda a quien tenga esa molestia
  minutos?: number;
};
```

El `reinicioSemanal` de la plantilla es el **valor inicial** de la casilla del lunes al
elegirla; cada cliente lo cambia para sí. Los días por semana salen de `dias.length`.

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
4. Orden por puntaje; empate → la de más días. Devuelve la mejor y hasta 2 alternativas, cada
   una con sus razones (para las 3 líneas de "por qué").

### Escritura: Cloud Functions

El cliente no escribe su documento directo. Funciones callable nuevas:

- **`elegirRutina({ plantillaId, reinicioSemanal })`**: verifica que la plantilla exista y sea
  `visibleClientes`; escribe `rutinaAsignada` = copia con el `reinicioSemanal` del cliente y
  `plantillaOrigenId = plantillaId`. Como sigue la plantilla, cuando el entrenador la edite le
  llega el cambio (`propagarASeguidoras`). Conserva `pesoPorEjercicio`.
- **`guardarRutinaPropia({ rutina })`**: valida forma y tamaños (1–7 días, ≤ 20 ejercicios por
  día, textos ≤ 60 caracteres, series 1–10, **sin `variaciones`**, cada ejercicio del banco),
  escribe `rutinaAsignada` con id `propia-<n>` y `plantillaOrigenId = ""`.
- **`cambiarReinicioSemanal({ valor })`**: solo la casilla, sobre la rutina que tenga.
- **`volverARutinaAnterior()`**: intercambia `rutinaAsignada` ↔ `rutinaAnterior`.

Ninguna toca el día del ciclo (`diaActualIndex`, `diaAnclaFecha`, `ultimoDia*`).

### La casilla del lunes al editar una plantilla

`RutinaRepository.propagarASeguidoras` (app) copia la plantilla **entera** a quien la sigue,
incluido su `reinicioSemanal`. Para no borrar lo que eligió cada clienta:

- Las funciones de la web que escriben la casilla (`elegirRutina`, `cambiarReinicioSemanal`,
  `volverARutinaAnterior`) guardan también **`reinicioSemanalElegido: boolean`** en el cliente.
- Al propagar, si el cliente tiene `reinicioSemanalElegido`, su copia lleva ese valor; si no
  (las que asignó el entrenador), manda la plantilla como siempre
  (`domain/PropagacionPlantilla.kt`, con prueba).
- Cuando el entrenador le asigna una rutina desde la app (`asignarRutina`), se borra
  `reinicioSemanalElegido`: vuelve a mandar la plantilla.

### Rutina anterior

```ts
rutinaAnterior?: { rutina: Rutina; plantillaOrigenId: string } | null;
```

- `elegirRutina` y `guardarRutinaPropia`, **cuando cambian a otra rutina**, guardan la actual
  en `rutinaAnterior` antes de escribir la nueva. Editar la propia o cambiar solo la casilla
  **no** la toca.
- Solo se guarda **una** anterior (la inmediata).
- `volverARutinaAnterior` intercambia las dos, así que se puede ir y regresar. Si la anterior
  era una plantilla que sigue existiendo, se restaura con su versión **actual** y vuelve a
  seguirla; si ya no existe, se restaura la copia guardada como propia. En ambos casos se
  conserva la casilla que tenía.
- No toca el día del ciclo. `propagarASeguidoras` no toca `rutinaAnterior`.

### Notificaciones al entrenador

Después de escribir, cada función manda el push a `TEMA_ENTRENADOR` (con `try/catch`, como
`notificarAlEntrenador` en `avisarFalta.ts`: si el push falla, el cambio queda guardado igual).
Un push por cada **Guardar** / **Usar esta rutina** / **Regresar**, nunca por cada tecla.

- Cambio a una rutina del entrenador: **"Ana cambió de rutina"** · "Ahora sigue Glúteo 4 días."
- Propia nueva: **"Ana armó su propia rutina"** · "Pierna, Empuje, Jalón · 3 días."
- Edición de la propia o de la casilla: **"Ana modificó su rutina"** · "Mi rutina de 4 días."
- Regreso: **"Ana regresó a su rutina anterior"** · "Ahora sigue Fuerza 3 días."

Textos aprobados por el entrenador (2026-12-02).

## Cambios en la app

### Editor de rutinas: agregar ejercicios del banco

Hoy cada ejercicio se agrega escribiendo su nombre (`EjercicioRow`). Pasa a:

- **Agregar ejercicios** abre el selector del banco: **buscador** (sin acentos ni mayúsculas,
  también por alias, como `buscarEjercicio`) y los ejercicios **acomodados por grupo muscular**
  (`domain/GruposEjercicio.kt` y la configuración de Grupos de ejercicios). Primero salen los
  grupos que se leen en el nombre del día ("Pierna y glúteo" → Glúteo, Cuádriceps…), como en la
  web (`gruposDelDia`). Selección múltiple con GIF; los que ya están en el día se marcan.
  Diseño elegido: **A, lista por grupo** (entrenador, 2026-12-02), en
  `ui/rutinas/SelectorEjerciciosBanco.kt`; las secciones salen de `domain/SelectorBanco.kt`.
- Cada ejercicio del día se ve como fila con GIF, nombre (del banco, ya no se escribe) y
  series × reps y peso o nota editables. El menú ⋮ trae **Cambiar ejercicio** (el selector con
  uno solo), **Subir**, **Bajar** y **Quitar**.
- Los ejercicios viejos escritos a mano siguen funcionando; si su nombre no está en el banco,
  se ven sin GIF y se pueden cambiar con **Cambiar ejercicio**.
- Variaciones y "Reiniciar el ciclo cada lunes" quedan como están.
- Se guarda el nombre del banco en `Ejercicio.nombre`, como hoy: la web ya liga por nombre.

### Mostrar en Mi rutina

Una fila en el editor ("Mostrar en Mi rutina · Sí · Intermedio · …") abre la pantalla con el
interruptor, la descripción y las etiquetas (diseño "App · Mostrar en Mi rutina").

### Propagación

`propagarASeguidoras` respeta el `reinicioSemanal` de cada cliente (arriba).

## El día del ciclo al cambiar

No se regresa al Día 1. Se conserva el número de día; si la rutina nueva tiene menos días,
`interpretar` ya acota el índice, así que cae en un día válido. Con "Reiniciar los lunes al
Día 1", el lunes siguiente arranca en el Día 1.

## Fases

1. **App:** selector del banco por grupo en el editor de rutinas, pantalla "Mostrar en Mi
   rutina" con etiquetas, arreglo de la propagación y reglas de `rutinas`.
2. **Web + functions:** ventana Mi rutina, cuestionario (con colores sólidos hasta tener las
   imágenes), `recomendarRutina.ts`, confirmaciones, `elegirRutina`, `cambiarReinicioSemanal`,
   `volverARutinaAnterior` y los push.
3. **Web + functions:** Armar la mía con la hoja del banco y `guardarRutinaPropia` con push.
