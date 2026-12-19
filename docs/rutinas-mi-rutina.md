# Las rutinas de "Mi rutina"

Propuesta del 2026-12-03 para el cuestionario de Mi rutina. Solo usan ejercicios del banco (los
nombres son exactos) y no llevan variaciones.

- **A · Principiante:** máquinas, técnica y constancia.
- **B · Intermedio:** máquinas y peso libre.
- **C · Avanzado:** ejercicios compuestos pesados al inicio de cada día.

Las de Grasa y Salud trabajan en circuito, con más repeticiones, poco descanso y cardio. Las de
Músculo, Fuerza y Tonificar empiezan con el ejercicio más pesado del día y siguen con accesorios.

## Buenas prácticas que siguen todas

- **Calentamiento:** 5–8 min de cardio suave y 1–2 series ligeras de aproximación del primer
  ejercicio (no cuentan en las series de la tabla).
- **Orden:** del ejercicio más grande y pesado al más chico; core y cardio al final.
- **Equilibrio:** cada semana lleva empuje y jalón, cuádriceps y femoral/glúteo, para no
  descompensar postura ni rodillas.
- **Volumen:** 10–20 series por músculo a la semana en las de Músculo; menos en principiantes.
- **Esfuerzo:** terminar cada serie con 1–3 repeticiones "en reserva". Principiantes, con 2–3.
- **Progresión doble:** cuando completas el tope del rango (p. ej. 12 de "10-12") en todas las
  series, sube el peso lo mínimo y vuelve al inicio del rango.
- **Descanso:** fuerza 2–3 min en los compuestos; músculo 60–120 s; circuitos 30–45 s entre
  ejercicios y 1–2 min entre rondas.
- **Descarga:** cada 6–8 semanas, una semana con la mitad de las series.
- "×lado" = por pierna o por brazo. En cardio, la "serie" es un bloque de minutos.

## Molestias (etiqueta "evita" de cada rutina)

- **Aptas para cualquier molestia:** A1, A2, A5 y B1. No cargan la columna con peso, no
  doblan la rodilla con carga y no llevan peso por encima de la cabeza.
- Las demás llevan en "evita" las molestias para las que no se recomiendan, y el cuestionario
  ya no se las ofrece a quien marcó esa molestia.
- **Cuidan la rodilla:** B14, B15, B16 y B17 (principales, etiqueta `cuida: rodilla`). Son la
  opción de 3 a 6 días para quien marcó rodilla, porque las demás de esos días la evitan.
- **Cuidan el hombro:** B18, B19, B20 y B21 (principales, etiqueta `cuida: hombro`). Empuje en
  máquina y con mancuernas, sin press por encima de la cabeza, fondos, remo al mentón ni
  extensiones trasnuca; mucho hombro posterior (face pull, rear delt) y jalón con agarre cerrado.
- **Cuidan la espalda baja:** B22, B23, B24 y B25 (principales, etiqueta `cuida: espalda`). Sin
  carga sobre la columna: nada de barra en la espalda, peso muerto con barra ni remo inclinado.
  Remos con apoyo, belt squat y prensa, y bisagra solo con peso muerto rumano con mancuernas
  ligero.

## Aviso amarillo por molestia

En las rutinas que cuidan una molestia, los ejercicios que la pueden cargar llevan, debajo del
peso sugerido, un aviso amarillo: "Haz este ejercicio con precaución, podría ser incómodo para tu
rodilla / hombro / espalda baja. Ante cualquier incomodidad, coméntalo con tu coach." Sale aunque
la clienta cambie el ejercicio por otro que también la cargue. La lista vive en
`web/src/cuidaMolestia.ts`:

- **Rodilla:** todo ejercicio con cuádriceps al 100 % en el banco (prensas, extensión, búlgara,
  sentadillas, zancadas, subidas al cajón).
- **Hombro:** press de pecho (banca, inclinado, con mancuernas, en máquina), aperturas, cruce de
  poleas, pec deck, lagartijas, fondos, press militar y Arnold, elevaciones laterales y frontales,
  remo al mentón, pullover, dominadas, jalón al pecho y con agarre abierto, extensiones de tríceps
  trasnuca y press california.
- **Espalda baja:** peso muerto (todas sus variantes), buenos días, hiperextensiones, sentadilla con
  barra, frontal, en Smith y goblet, zancadas, remo con barra y en T, swing con kettlebell, press
  militar de pie, encogimientos con barra, hip thrust libre, elevación de piernas, giros rusos y
  abdominales completos.

## Resumen

| Rutina | Nivel | Días | Tipo | Objetivo | Zona | Tiempo | Evita | Prioridad |
|---|---|---|---|---|---|---|---|---|
| A1 | Principiante | 2 | Full Body | Músculo, fuerza, tonificar | Parejo | 45 | — | — |
| A2 | Principiante | 2 | Circuito cuerpo completo | Grasa, salud | Parejo | 45 | — | — |
| A3 | Principiante | 3 | Full Body | Músculo, fuerza, tonificar | Parejo | 45 | Rodilla, hombro | — |
| A4 | Principiante | 3 | Glúteo y pierna | Tonificar, músculo | Pierna | 45 | Rodilla | — |
| A5 | Principiante | 3 | Circuito con cardio | Grasa, salud | Parejo | 45 | — | — |
| A6 | Principiante | 4 | Upper/Lower | Músculo, tonificar | Superior | 45 | Rodilla, hombro | — |
| B1 | Intermedio | 2 | Cuerpo completo | Grasa, salud | Parejo | 45 | — | — |
| B2 | Intermedio | 3 | Full Body Fuerza | Fuerza, músculo | Parejo | 75 | Rodilla, hombro, espalda | — |
| B3 | Intermedio | 4 | Upper/Lower | Músculo, tonificar | Parejo | 75 | Rodilla, hombro, espalda | — |
| B4 | Intermedio | 4 | Énfasis glúteo y pierna | Tonificar, músculo | Pierna | 75 | Rodilla, hombro, espalda | — |
| B5 | Intermedio | 4 | Énfasis tren superior | Músculo | Superior | 75 | Rodilla, hombro, espalda | — |
| B6 | Intermedio | 4 | Metabólica | Grasa, salud | Parejo | 45 | Rodilla, hombro | — |
| B7 | Intermedio | 5 | Legs + Push/Pull | Músculo, tonificar | Pierna | 75 | Rodilla, hombro, espalda | — |
| C1 | Avanzado | 3 | Full Body 5×5 | Fuerza | Parejo | 75 | Rodilla, hombro, espalda | — |
| C2 | Avanzado | 4 | Upper/Lower Fuerza | Fuerza, músculo | Parejo | 75 | Rodilla, hombro, espalda | — |
| C3 | Avanzado | 4 | Glúteo | Tonificar, músculo | Pierna | 75 | Rodilla, hombro, espalda | — |
| C4 | Avanzado | 5 | Énfasis tren superior | Músculo | Superior | 75 | Rodilla, hombro, espalda | — |
| C5 | Avanzado | 5 | Metabólica | Grasa, salud | Parejo | 45 | Rodilla, hombro, espalda | — |
| C6 | Avanzado | 6 | Push/Pull/Legs | Músculo, fuerza | Parejo | 75 | Rodilla, hombro, espalda | — |
| C7 | Avanzado | 6 | Push/Pull/Legs Glúteo | Tonificar, músculo | Pierna | 75 | Rodilla, hombro, espalda | — |
| A7 | Principiante | 3 | Full Body | Todos | Parejo | 90 | Rodilla, hombro | Principal |
| A8 | Principiante | 4 | Upper/Lower | Todos | Parejo | 90 | Rodilla, hombro | Principal |
| A9 | Principiante | 3 | Push/Pull/Legs | Todos | Parejo | 90 | Rodilla, hombro | Principal |
| B8 | Intermedio | 4 | Upper/Lower | Todos | Parejo | 90 | Rodilla, hombro, espalda | Principal |
| B9 | Intermedio | 3 | Push/Pull/Legs | Todos | Parejo | 90 | Rodilla, hombro, espalda | Principal |
| B10 | Intermedio | 5 | PPL + Upper/Lower | Todos | Parejo | 90 | Rodilla, hombro, espalda | Principal |
| B11 | Intermedio | 3 | Arnold Split | Todos | Parejo | 90 | Rodilla, hombro, espalda | Principal |
| B12 | Intermedio | 6 | Push/Pull/Legs ×2 | Todos | Parejo | 90 | Rodilla, hombro, espalda | Principal |
| B13 | Intermedio | 5 | Pierna ×3 | Todos | Pierna | 90 | Rodilla, hombro, espalda | Principal · mujeres |
| C8 | Avanzado | 6 | Arnold Split | Todos | Parejo | 90 | Rodilla, hombro, espalda | Principal |
| C9 | Avanzado | 5 | PPL + Upper/Lower | Todos | Parejo | 90 | Rodilla, hombro, espalda | Principal |
| C10 | Avanzado | 4 | Upper/Lower | Todos | Parejo | 90 | Rodilla, hombro, espalda | Principal |
| B14 | Intermedio | 3 | Push/Pull/Legs R | Todos | Parejo | 90 | Hombro | Principal · rodilla |
| B15 | Intermedio | 4 | Upper/Lower R | Todos | Parejo | 90 | Hombro | Principal · rodilla |
| B16 | Intermedio | 5 | Legs + Push/Pull R | Todos | Parejo | 90 | Hombro | Principal · rodilla |
| B17 | Intermedio | 6 | Arnold Split R | Todos | Parejo | 90 | Hombro | Principal · rodilla |
| B18 | Intermedio | 3 | Push/Pull/Legs H | Todos | Parejo | 90 | Rodilla, espalda | Principal · hombro |
| B19 | Intermedio | 4 | Upper/Lower H | Todos | Parejo | 90 | Rodilla, espalda | Principal · hombro |
| B20 | Intermedio | 5 | Legs + Push/Pull H | Todos | Parejo | 90 | Rodilla, espalda | Principal · hombro |
| B21 | Intermedio | 6 | Arnold Split H | Todos | Parejo | 90 | Rodilla, espalda | Principal · hombro |
| B22 | Intermedio | 3 | Push/Pull/Legs E | Todos | Parejo | 90 | Rodilla, hombro | Principal · espalda |
| B23 | Intermedio | 4 | Upper/Lower E | Todos | Parejo | 90 | Rodilla, hombro | Principal · espalda |
| B24 | Intermedio | 5 | Legs + Push/Pull E | Todos | Parejo | 90 | Rodilla, hombro | Principal · espalda |
| B25 | Intermedio | 6 | Arnold Split E | Todos | Parejo | 90 | Rodilla, hombro | Principal · espalda |

---

## A · Principiante

### A1 · Full Body (2 días)
Músculo, fuerza, tonificar · Parejo · 45 min · Apta para cualquier molestia. Descanso 60–90 s.
Todo en máquina y polea, para aprender la técnica con seguridad.

**Día 1 · Cuerpo completo A**

| Ejercicio | Series | Reps |
|---|---|---|
| Press de pecho en máquina neutro | 3 | 10-12 |
| Jalón al pecho | 3 | 10-12 |
| Hip thrust en máquina de discos | 3 | 10-12 |
| Curl femoral sentado | 3 | 10-12 |
| Elevaciones laterales | 2 | 12-15 |
| Plancha | 3 | 30-45 s |

**Día 2 · Cuerpo completo B**

| Ejercicio | Series | Reps |
|---|---|---|
| Remo en máquina | 3 | 10-12 |
| Pec deck | 3 | 12 |
| Abductores en máquina | 3 | 12-15 |
| Aductores en máquina | 3 | 12-15 |
| Curl en polea | 2 | 12 |
| Extensión de tríceps con cuerda | 2 | 12 |
| Plancha | 3 | 30 s |

### A2 · Circuito cuerpo completo (2 días)
Grasa, salud · Parejo · 45 min · Apta para cualquier molestia. Los ejercicios de fuerza van en
circuito (uno tras otro, 30–45 s de descanso; 3 rondas), entre dos bloques de cardio.

**Día 1 · Circuito A**

| Ejercicio | Series | Reps |
|---|---|---|
| Elíptica | 1 | 8 min |
| Hip thrust en máquina de discos | 3 | 15 |
| Jalón al pecho | 3 | 15 |
| Press de pecho en máquina neutro | 3 | 15 |
| Curl femoral sentado | 3 | 15 |
| Plancha | 3 | 30 s |
| Bicicleta | 1 | 10 min |

**Día 2 · Circuito B**

| Ejercicio | Series | Reps |
|---|---|---|
| Caminadora | 1 | 8 min |
| Remo sentado en polea | 3 | 15 |
| Abductores en máquina | 3 | 15-20 |
| Pec deck | 3 | 15 |
| Aductores en máquina | 3 | 15 |
| Plancha | 3 | 30-45 s |
| Elíptica | 1 | 10 min |

### A3 · Full Body (3 días)
Músculo, fuerza, tonificar · Parejo · 45 min · Evita: rodilla, hombro. Descanso 90 s en el
primer ejercicio y 60–90 s en los demás. Cada día empieza con un ejercicio de pierna distinto.

**Día 1 · Cuerpo completo A**

| Ejercicio | Series | Reps |
|---|---|---|
| Prensa de piernas | 3 | 10 |
| Press de pecho en máquina neutro | 3 | 10 |
| Jalón al pecho | 3 | 10 |
| Curl femoral sentado | 3 | 12 |
| Elevaciones laterales | 2 | 15 |
| Crunch en máquina | 2 | 15 |

**Día 2 · Cuerpo completo B**

| Ejercicio | Series | Reps |
|---|---|---|
| Hip thrust en máquina de discos | 3 | 10 |
| Remo en máquina | 3 | 10 |
| Press militar en máquina | 3 | 10 |
| Extensión de cuádriceps | 2 | 12-15 |
| Curl en polea | 2 | 12 |
| Plancha | 3 | 30 s |

**Día 3 · Cuerpo completo C**

| Ejercicio | Series | Reps |
|---|---|---|
| Sentadilla hack en máquina | 3 | 10 |
| Pec deck | 3 | 12 |
| Jalón con triángulo | 3 | 10 |
| Curl femoral acostado | 3 | 12 |
| Extensión de tríceps con cuerda | 2 | 12 |
| Elevación de talones sentado | 3 | 15 |

### A4 · Glúteo y pierna (3 días)
Tonificar, músculo · Pierna · 45 min · Evita: rodilla. Dos días de pierna (glúteo y
cuádriceps) y uno de tren superior para no descuidarlo. Descanso 60–90 s.

**Día 1 · Glúteo**

| Ejercicio | Series | Reps |
|---|---|---|
| Hip thrust en máquina de discos | 4 | 10-12 |
| Prensa con pies abiertos | 3 | 12 |
| Abductores en máquina | 3 | 15 |
| Patada de glúteo en máquina | 3 | 12 ×lado |
| Curl femoral sentado | 3 | 12 |

**Día 2 · Tren superior**

| Ejercicio | Series | Reps |
|---|---|---|
| Jalón al pecho | 3 | 10-12 |
| Press de pecho en máquina neutro | 3 | 10-12 |
| Remo sentado en polea | 3 | 12 |
| Elevaciones laterales | 3 | 12-15 |
| Plancha | 3 | 30 s |

**Día 3 · Pierna**

| Ejercicio | Series | Reps |
|---|---|---|
| Prensa de piernas | 3 | 12 |
| Curl femoral acostado | 3 | 12 |
| Extensión de cuádriceps | 3 | 12-15 |
| Abductores en máquina | 3 | 15 |
| Elevación de talones sentado | 3 | 15 |

### A5 · Circuito con cardio (3 días)
Grasa, salud · Parejo · 45 min · Apta para cualquier molestia. Circuito de fuerza (30–45 s entre
ejercicios, 3 rondas) entre cardio al inicio y al final.

**Día 1**

| Ejercicio | Series | Reps |
|---|---|---|
| Bicicleta | 1 | 8 min |
| Hip thrust en máquina de discos | 3 | 15 |
| Jalón al pecho | 3 | 15 |
| Pec deck | 3 | 15 |
| Curl femoral sentado | 3 | 15 |
| Elíptica | 1 | 12 min |

**Día 2**

| Ejercicio | Series | Reps |
|---|---|---|
| Caminadora | 1 | 8 min |
| Remo en máquina | 3 | 15 |
| Abductores en máquina | 3 | 20 |
| Press de pecho en máquina neutro | 3 | 15 |
| Plancha | 3 | 30-45 s |
| Bicicleta | 1 | 12 min |

**Día 3**

| Ejercicio | Series | Reps |
|---|---|---|
| Elíptica | 1 | 8 min |
| Aductores en máquina | 3 | 15 |
| Remo sentado en polea | 3 | 15 |
| Patada de glúteo en máquina | 3 | 15 ×lado |
| Plancha | 3 | 30 s |
| Caminadora | 1 | 12 min |

### A6 · Upper/Lower (4 días)
Músculo, tonificar · Superior · 45 min · Evita: rodilla, hombro. Dos días de torso con más
volumen de tren superior y dos de pierna. Descanso 60–90 s.

**Día 1 · Superior A**

| Ejercicio | Series | Reps |
|---|---|---|
| Press de pecho en máquina neutro | 3 | 10 |
| Jalón al pecho | 3 | 10 |
| Press militar en máquina | 3 | 10 |
| Remo en máquina | 3 | 10 |
| Curl en polea | 2 | 12 |
| Extensión de tríceps con cuerda | 2 | 12 |

**Día 2 · Inferior A**

| Ejercicio | Series | Reps |
|---|---|---|
| Prensa de piernas | 3 | 10 |
| Curl femoral sentado | 3 | 12 |
| Hip thrust en máquina de discos | 3 | 10 |
| Elevación de talones sentado | 3 | 15 |
| Crunch en máquina | 3 | 15 |

**Día 3 · Superior B**

| Ejercicio | Series | Reps |
|---|---|---|
| Press inclinado con mancuernas | 3 | 10 |
| Remo sentado en polea | 3 | 10 |
| Pec deck | 3 | 12 |
| Jalón con triángulo | 3 | 10 |
| Elevaciones laterales | 3 | 15 |
| Curl martillo | 2 | 12 |

**Día 4 · Inferior B**

| Ejercicio | Series | Reps |
|---|---|---|
| Sentadilla hack en máquina | 3 | 10 |
| Curl femoral acostado | 3 | 12 |
| Abductores en máquina | 3 | 15 |
| Extensión de cuádriceps | 2 | 15 |
| Plancha | 3 | 30 s |

---

## B · Intermedio

### B1 · Cuerpo completo (2 días)
Grasa, salud · Parejo · 45 min · Apta para cualquier molestia. Ejercicios en pares (superseries
de empuje y jalón, 45 s entre pares) y cardio por intervalos al final: 1 min fuerte, 1 min suave.

**Día 1**

| Ejercicio | Series | Reps |
|---|---|---|
| Hip thrust en máquina de barras | 4 | 12 |
| Jalón al pecho | 4 | 12 |
| Press de pecho en máquina neutro | 3 | 12 |
| Curl femoral acostado | 3 | 12 |
| Face pull | 3 | 15 |
| Plancha lateral | 3 | 30 s ×lado |
| Bicicleta | 1 | 10 min |

**Día 2**

| Ejercicio | Series | Reps |
|---|---|---|
| Remo con mancuerna | 3 | 12 ×lado |
| Patada de glúteo en polea | 3 | 15 ×lado |
| Pec deck | 3 | 15 |
| Abductores en máquina | 3 | 20 |
| Elevaciones laterales en polea | 3 | 15 ×lado |
| Plancha | 3 | 30-45 s |
| Elíptica | 1 | 10 min |

### B2 · Full Body Fuerza (3 días)
Fuerza, músculo · Parejo · 75 min · Evita: rodilla, hombro, espalda. El primer ejercicio de
cada día es pesado (6–8 reps, 2 min de descanso); el resto, 8–12 reps con 90 s.

**Día 1 · Cuerpo completo A**

| Ejercicio | Series | Reps |
|---|---|---|
| Sentadilla en Smith | 4 | 6-8 |
| Press de banca | 4 | 6-8 |
| Remo con mancuerna | 3 | 10 ×lado |
| Peso muerto rumano con mancuernas | 3 | 10 |
| Elevaciones laterales | 3 | 12-15 |
| Curl con barra Z | 3 | 10 |
| Crunch en polea | 3 | 12 |

**Día 2 · Cuerpo completo B**

| Ejercicio | Series | Reps |
|---|---|---|
| Hip thrust libre | 4 | 8 |
| Press militar con mancuernas | 4 | 8 |
| Jalón al pecho | 4 | 8-10 |
| Prensa de piernas | 3 | 10-12 |
| Press inclinado con mancuernas | 3 | 10 |
| Extensión de tríceps con cuerda | 3 | 12 |
| Plancha | 3 | 40 s |

**Día 3 · Cuerpo completo C**

| Ejercicio | Series | Reps |
|---|---|---|
| Sentadilla goblet | 3 | 10 |
| Remo sentado en polea | 4 | 8 |
| Press con mancuernas | 4 | 8 |
| Curl femoral acostado | 3 | 10-12 |
| Face pull | 3 | 15 |
| Curl martillo | 3 | 10 |
| Elevación de talones de pie | 3 | 12 |

### B3 · Upper/Lower (4 días)
Músculo, tonificar · Parejo · 75 min · Evita: rodilla, hombro, espalda. Días A más pesados y
días B de más volumen. Descanso 90–120 s en compuestos y 60–90 s en accesorios.

**Día 1 · Superior A**

| Ejercicio | Series | Reps |
|---|---|---|
| Press de banca | 4 | 8 |
| Remo con barra | 4 | 8 |
| Press militar con mancuernas | 3 | 10 |
| Jalón al pecho | 3 | 10 |
| Elevaciones laterales | 3 | 12-15 |
| Curl con mancuernas | 3 | 10-12 |
| Extensión de tríceps con cuerda | 3 | 10-12 |

**Día 2 · Inferior A**

| Ejercicio | Series | Reps |
|---|---|---|
| Sentadilla en Smith | 4 | 8 |
| Peso muerto rumano | 3 | 8-10 |
| Prensa de piernas | 3 | 12 |
| Curl femoral sentado | 3 | 12 |
| Elevación de talones de pie | 4 | 12 |
| Crunch en polea | 3 | 12 |

**Día 3 · Superior B**

| Ejercicio | Series | Reps |
|---|---|---|
| Press inclinado con mancuernas | 4 | 10 |
| Jalón con triángulo | 4 | 10 |
| Remo sentado en polea | 3 | 12 |
| Aperturas en polea media | 3 | 12-15 |
| Face pull | 3 | 15 |
| Curl inclinado con mancuernas | 3 | 12 |
| Extensión de tríceps trasnuca en polea | 3 | 12 |

**Día 4 · Inferior B**

| Ejercicio | Series | Reps |
|---|---|---|
| Hip thrust libre | 4 | 8-10 |
| Sentadilla búlgara | 3 | 10 ×lado |
| Extensión de cuádriceps | 3 | 12-15 |
| Curl femoral acostado | 3 | 12 |
| Abductores en máquina | 3 | 15 |
| Elevación de talones sentado | 3 | 15 |
| Plancha | 3 | 45 s |

### B4 · Énfasis glúteo y pierna (4 días)
Tonificar, músculo · Pierna · 75 min · Evita: rodilla, hombro, espalda. Tres días de pierna
(dos de glúteo y uno de cuádriceps) y uno de tren superior. Descanso 90 s en compuestos.

**Día 1 · Glúteo**

| Ejercicio | Series | Reps |
|---|---|---|
| Hip thrust libre | 4 | 8-10 |
| Peso muerto rumano con mancuernas | 4 | 10 |
| Sentadilla búlgara | 3 | 10 ×lado |
| Abductores en máquina | 3 | 15-20 |
| Patada de glúteo en polea | 3 | 12-15 ×lado |
| Plancha lateral | 3 | 30 s ×lado |

**Día 2 · Tren superior**

| Ejercicio | Series | Reps |
|---|---|---|
| Jalón al pecho | 4 | 10 |
| Press con mancuernas | 3 | 10 |
| Remo sentado en polea | 3 | 12 |
| Press militar con mancuernas | 3 | 10 |
| Elevaciones laterales | 3 | 15 |
| Extensión de tríceps con cuerda | 2 | 12 |
| Curl en polea | 2 | 12 |

**Día 3 · Cuádriceps**

| Ejercicio | Series | Reps |
|---|---|---|
| Sentadilla hack en máquina | 4 | 8-10 |
| Prensa de piernas | 3 | 12 |
| Zancadas con mancuernas | 3 | 10 ×lado |
| Extensión de cuádriceps | 3 | 15 |
| Aductores en máquina | 3 | 15 |
| Elevación de talones de pie | 4 | 12 |

**Día 4 · Glúteo y femoral**

| Ejercicio | Series | Reps |
|---|---|---|
| Hip thrust en máquina de barras | 4 | 12 |
| Curl femoral acostado | 4 | 10-12 |
| Prensa con pies abiertos | 3 | 12 |
| Abductores en máquina | 3 | 15 |
| Patada de glúteo en máquina | 3 | 15 ×lado |
| Crunch en polea | 3 | 12 |

### B5 · Énfasis tren superior (4 días)
Músculo · Superior · 75 min · Evita: rodilla, hombro, espalda. Tres días de torso y brazos y uno
de pierna completa. Descanso 90 s en compuestos y 60 s en accesorios.

**Día 1 · Pecho y espalda**

| Ejercicio | Series | Reps |
|---|---|---|
| Press de banca | 4 | 8 |
| Dominadas asistidas | 4 | 8-10 |
| Press inclinado con mancuernas | 3 | 10 |
| Remo con mancuerna | 3 | 10 ×lado |
| Cruce de poleas | 3 | 12-15 |
| Pullover en polea | 3 | 12 |

**Día 2 · Pierna**

| Ejercicio | Series | Reps |
|---|---|---|
| Sentadilla en Smith | 4 | 8 |
| Peso muerto rumano con mancuernas | 3 | 10 |
| Prensa de piernas | 3 | 12 |
| Curl femoral sentado | 3 | 12 |
| Elevación de talones de pie | 3 | 12 |
| Crunch en máquina | 3 | 15 |

**Día 3 · Hombro y brazo**

| Ejercicio | Series | Reps |
|---|---|---|
| Press militar con mancuernas | 4 | 8-10 |
| Elevaciones laterales | 4 | 12-15 |
| Rear delt en máquina | 3 | 15 |
| Curl con barra Z | 3 | 10 |
| Press francés | 3 | 10 |
| Curl martillo | 3 | 12 |
| Extensión de tríceps con cuerda | 3 | 12 |

**Día 4 · Espalda y pecho**

| Ejercicio | Series | Reps |
|---|---|---|
| Jalón al pecho | 4 | 10 |
| Remo sentado en polea | 4 | 10 |
| Press con mancuernas | 3 | 10 |
| Pec deck | 3 | 12-15 |
| Face pull | 3 | 15 |
| Curl inclinado con mancuernas | 3 | 12 |

### B6 · Metabólica (4 días)
Grasa, salud · Parejo · 45 min · Evita: rodilla, hombro. Circuito de fuerza (30 s entre
ejercicios, 3 rondas) con bloques cortos de alta intensidad y cardio al final.

**Día 1**

| Ejercicio | Series | Reps |
|---|---|---|
| Sentadilla goblet | 3 | 15 |
| Jalón al pecho | 3 | 15 |
| Hip thrust en máquina de barras | 3 | 15 |
| Press con mancuernas | 3 | 12-15 |
| Escaladores | 3 | 30 s |
| Bicicleta | 1 | 10 min |

**Día 2**

| Ejercicio | Series | Reps |
|---|---|---|
| Remo sentado en polea | 3 | 15 |
| Zancadas caminando | 3 | 12 ×lado |
| Press militar en máquina | 3 | 12 |
| Curl femoral acostado | 3 | 15 |
| Escaladores | 4 | 30 s |
| Plancha | 3 | 40 s |

**Día 3**

| Ejercicio | Series | Reps |
|---|---|---|
| Prensa de piernas | 3 | 15 |
| Remo con mancuerna | 3 | 12 ×lado |
| Lagartijas | 3 | 10-15 |
| Abductores en máquina | 3 | 20 |
| Escaladores | 4 | 45 s |
| Plancha | 3 | 30-45 s |

**Día 4**

| Ejercicio | Series | Reps |
|---|---|---|
| Caminadora | 1 | 10 min |
| Hip thrust libre | 3 | 15 |
| Jalón con triángulo | 3 | 15 |
| Pec deck | 3 | 15 |
| Plancha lateral | 3 | 30 s ×lado |
| Elíptica | 1 | 12 min |

### B7 · Legs + Push/Pull (5 días)
Músculo, tonificar · Pierna · 75 min · Evita: rodilla, hombro, espalda. Tres días de pierna
alternados con dos de tren superior (empuje y jalón). Descanso 90 s en compuestos.

**Día 1 · Glúteo**

| Ejercicio | Series | Reps |
|---|---|---|
| Hip thrust libre | 4 | 8-10 |
| Peso muerto rumano | 4 | 8-10 |
| Sentadilla búlgara | 3 | 10 ×lado |
| Abductores en máquina | 3 | 15 |
| Patada de glúteo en polea | 3 | 12 ×lado |

**Día 2 · Empuje**

| Ejercicio | Series | Reps |
|---|---|---|
| Press con mancuernas | 4 | 8-10 |
| Press militar con mancuernas | 3 | 10 |
| Press inclinado con mancuernas | 3 | 10 |
| Elevaciones laterales | 4 | 12-15 |
| Extensión de tríceps con cuerda | 3 | 12 |
| Plancha | 3 | 45 s |

**Día 3 · Cuádriceps**

| Ejercicio | Series | Reps |
|---|---|---|
| Sentadilla hack en máquina | 4 | 8-10 |
| Prensa de piernas | 3 | 10-12 |
| Zancadas con mancuernas | 3 | 10 ×lado |
| Extensión de cuádriceps | 3 | 12-15 |
| Elevación de talones de pie | 4 | 12 |

**Día 4 · Jalón**

| Ejercicio | Series | Reps |
|---|---|---|
| Jalón al pecho | 4 | 8-10 |
| Remo con mancuerna | 3 | 10 ×lado |
| Remo sentado en polea | 3 | 12 |
| Face pull | 3 | 15 |
| Curl con mancuernas | 3 | 10-12 |
| Curl martillo | 2 | 12 |

**Día 5 · Glúteo y femoral**

| Ejercicio | Series | Reps |
|---|---|---|
| Hip thrust en máquina de barras | 4 | 10-12 |
| Curl femoral acostado | 4 | 10-12 |
| Peso muerto unilateral con mancuerna | 3 | 10 ×lado |
| Prensa con pies abiertos | 3 | 12 |
| Abductores en máquina | 3 | 15 |
| Crunch en polea | 3 | 12 |

---

## C · Avanzado

### C1 · Full Body 5×5 (3 días)
Fuerza · Parejo · 75 min · Evita: rodilla, hombro, espalda. Los tres básicos (sentadilla, banca y
peso muerto) con pocas repeticiones y 2–3 min de descanso; accesorios con 90 s.

**Día 1 · Sentadilla**

| Ejercicio | Series | Reps |
|---|---|---|
| Sentadilla con barra | 5 | 5 |
| Press de banca | 4 | 6 |
| Remo con barra | 4 | 6-8 |
| Curl femoral acostado | 3 | 8-10 |
| Plancha | 3 | 45 s |

**Día 2 · Peso muerto y press militar**

| Ejercicio | Series | Reps |
|---|---|---|
| Peso muerto | 5 | 3-5 |
| Press militar | 4 | 5-6 |
| Dominadas | 4 | 6-8 |
| Sentadilla en Smith | 3 | 6 |
| Elevación de piernas en silla romana | 3 | 10 |

**Día 3 · Banca**

| Ejercicio | Series | Reps |
|---|---|---|
| Press de banca | 5 | 5 |
| Sentadilla con barra | 3 | 6-8 |
| Remo en T | 4 | 8 |
| Peso muerto rumano | 3 | 8 |
| Fondos de tríceps en paralelas | 3 | 8 |
| Face pull | 3 | 15 |

### C2 · Upper/Lower Fuerza (4 días)
Fuerza, músculo · Parejo · 75 min · Evita: rodilla, hombro, espalda. Días de fuerza (5×5,
2–3 min) y días de volumen (8–15 reps, 60–90 s).

**Día 1 · Superior fuerza**

| Ejercicio | Series | Reps |
|---|---|---|
| Press de banca | 5 | 5 |
| Remo con barra | 4 | 6 |
| Press militar | 3 | 6-8 |
| Dominadas | 3 | 6-8 |
| Curl con barra | 3 | 8 |
| Press francés | 3 | 8-10 |

**Día 2 · Inferior fuerza**

| Ejercicio | Series | Reps |
|---|---|---|
| Sentadilla con barra | 5 | 5 |
| Peso muerto rumano | 4 | 6-8 |
| Prensa de piernas | 3 | 10 |
| Curl femoral sentado | 3 | 10 |
| Elevación de talones de pie | 4 | 10 |
| Elevación de piernas en silla romana | 3 | 12 |

**Día 3 · Superior volumen**

| Ejercicio | Series | Reps |
|---|---|---|
| Press inclinado con mancuernas | 4 | 8-10 |
| Jalón con agarre abierto | 4 | 10 |
| Remo con mancuerna | 3 | 10 ×lado |
| Elevaciones laterales | 4 | 12-15 |
| Cruce de poleas | 3 | 12-15 |
| Face pull | 3 | 15 |
| Curl inclinado con mancuernas | 3 | 12 |

**Día 4 · Inferior volumen**

| Ejercicio | Series | Reps |
|---|---|---|
| Peso muerto | 4 | 4-6 |
| Sentadilla búlgara | 3 | 8-10 ×lado |
| Hip thrust libre | 3 | 8-10 |
| Extensión de cuádriceps | 3 | 12-15 |
| Curl femoral acostado | 3 | 12 |
| Elevación de talones sentado | 3 | 15 |

### C3 · Glúteo (4 días)
Tonificar, músculo · Pierna · 75 min · Evita: rodilla, hombro, espalda. Tres días de pierna con
glúteo como prioridad y uno de tren superior. Descanso 2 min en compuestos y 60–90 s en el resto.

**Día 1 · Glúteo fuerza**

| Ejercicio | Series | Reps |
|---|---|---|
| Hip thrust libre | 5 | 6-8 |
| Peso muerto sumo | 4 | 6 |
| Sentadilla búlgara | 3 | 8-10 ×lado |
| Abductores en máquina | 4 | 15 |
| Patada de glúteo en polea | 3 | 12 ×lado |

**Día 2 · Tren superior**

| Ejercicio | Series | Reps |
|---|---|---|
| Dominadas | 4 | 6-8 |
| Press con mancuernas | 4 | 8 |
| Remo con barra | 3 | 8 |
| Press militar con mancuernas | 3 | 10 |
| Elevaciones laterales | 3 | 15 |
| Face pull | 3 | 15 |

**Día 3 · Cuádriceps y glúteo**

| Ejercicio | Series | Reps |
|---|---|---|
| Sentadilla con barra | 4 | 6-8 |
| Prensa con pies abiertos | 3 | 10-12 |
| Zancadas caminando | 3 | 12 ×lado |
| Extensión de cuádriceps | 3 | 12-15 |
| Elevación de talones de pie | 4 | 12 |

**Día 4 · Glúteo y femoral**

| Ejercicio | Series | Reps |
|---|---|---|
| Peso muerto rumano | 4 | 8 |
| Hip thrust en máquina de barras | 3 | 10-12 |
| Curl femoral acostado | 3 | 10-12 |
| Abductores en máquina | 3 | 15 |
| Swing con kettlebell | 3 | 15 |
| Plancha lateral | 3 | 40 s ×lado |

### C4 · Énfasis tren superior (5 días)
Músculo · Superior · 75 min · Evita: rodilla, hombro, espalda. Un día por grupo (pecho, espalda,
pierna, hombro, brazos). Descanso 2 min en compuestos y 60–90 s en accesorios.

**Día 1 · Pecho y tríceps**

| Ejercicio | Series | Reps |
|---|---|---|
| Press de banca | 4 | 6-8 |
| Press inclinado con mancuernas | 4 | 8-10 |
| Fondos para pecho | 3 | 8-10 |
| Cruce de poleas | 3 | 12-15 |
| Extensión de tríceps con cuerda | 3 | 10-12 |
| Press francés | 3 | 10 |

**Día 2 · Espalda y bíceps**

| Ejercicio | Series | Reps |
|---|---|---|
| Dominadas | 4 | 6-8 |
| Remo con barra | 4 | 8 |
| Jalón con triángulo | 3 | 10 |
| Remo con mancuerna | 3 | 10 ×lado |
| Pullover en polea | 3 | 12 |
| Curl con barra | 3 | 8-10 |
| Curl martillo | 3 | 12 |

**Día 3 · Pierna**

| Ejercicio | Series | Reps |
|---|---|---|
| Sentadilla con barra | 4 | 6-8 |
| Peso muerto rumano | 3 | 8 |
| Prensa de piernas | 3 | 10-12 |
| Curl femoral acostado | 3 | 12 |
| Elevación de talones de pie | 4 | 12 |
| Elevación de piernas en silla romana | 3 | 12 |

**Día 4 · Hombro**

| Ejercicio | Series | Reps |
|---|---|---|
| Press militar | 4 | 6-8 |
| Press Arnold | 3 | 10 |
| Elevaciones laterales | 4 | 12-15 |
| Elevación lateral unilateral en polea | 3 | 15 ×lado |
| Rear delt en máquina | 3 | 15 |
| Encogimientos con mancuernas | 3 | 12 |

**Día 5 · Torso y brazos**

| Ejercicio | Series | Reps |
|---|---|---|
| Press inclinado con barra | 3 | 8 |
| Remo en T | 3 | 8-10 |
| Curl inclinado con mancuernas | 3 | 10-12 |
| Extensión de tríceps trasnuca en polea | 3 | 12 |
| Curl bayesiano en polea | 3 | 12 |
| Extensión de tríceps con cuerda | 3 | 12 |
| Crunch en polea | 3 | 12 |

### C5 · Metabólica (5 días)
Grasa, salud · Parejo · 45 min · Evita: rodilla, hombro, espalda. Fuerza en circuito (30 s entre
ejercicios, 3–4 rondas), intervalos de alta intensidad y un día de cardio largo.

**Día 1**

| Ejercicio | Series | Reps |
|---|---|---|
| Sentadilla goblet | 4 | 12 |
| Dominadas | 4 | 6-10 |
| Press con mancuernas | 3 | 12 |
| Swing con kettlebell | 4 | 15 |
| Escaladores | 3 | 30 s |
| Plancha | 3 | 45 s |

**Día 2**

| Ejercicio | Series | Reps |
|---|---|---|
| Hip thrust libre | 3 | 12 |
| Remo con mancuerna | 3 | 12 ×lado |
| Escaladores | 4 | 30 s |
| Bicicleta | 1 | 20 min |

**Día 3**

| Ejercicio | Series | Reps |
|---|---|---|
| Peso muerto rumano con mancuernas | 4 | 12 |
| Press militar con mancuernas | 3 | 12 |
| Zancadas caminando | 3 | 12 ×lado |
| Jalón al pecho | 3 | 12 |
| Escaladores | 5 | 45 s |
| Plancha | 3 | 30-45 s |

**Día 4**

| Ejercicio | Series | Reps |
|---|---|---|
| Sentadilla con salto | 3 | 12 |
| Lagartijas | 3 | 15 |
| Remo sentado en polea | 3 | 15 |
| Escaladores | 3 | 40 s |
| Escaladora | 1 | 15 min |

**Día 5**

| Ejercicio | Series | Reps |
|---|---|---|
| Plancha lateral | 4 | 30 s ×lado |
| Prensa de piernas | 3 | 15 |
| Press inclinado con mancuernas | 3 | 12 |
| Remo en T | 3 | 12 |
| Elíptica | 1 | 15 min |

### C6 · Push/Pull/Legs (6 días)
Músculo, fuerza · Parejo · 75 min · Evita: rodilla, hombro, espalda. Cada músculo dos veces por
semana: días A pesados (4–8 reps, 2–3 min) y días B de volumen (8–15 reps, 60–90 s).

**Día 1 · Empuje A**

| Ejercicio | Series | Reps |
|---|---|---|
| Press de banca | 4 | 5-6 |
| Press militar | 3 | 6-8 |
| Press inclinado con mancuernas | 3 | 8-10 |
| Elevaciones laterales | 4 | 12-15 |
| Fondos de tríceps en paralelas | 3 | 8-10 |
| Extensión de tríceps con cuerda | 3 | 12 |

**Día 2 · Jalón A**

| Ejercicio | Series | Reps |
|---|---|---|
| Peso muerto | 4 | 4-5 |
| Dominadas | 4 | 6-8 |
| Remo con barra | 3 | 8 |
| Face pull | 3 | 15 |
| Curl con barra | 3 | 8-10 |
| Curl martillo | 3 | 12 |

**Día 3 · Pierna A**

| Ejercicio | Series | Reps |
|---|---|---|
| Sentadilla con barra | 4 | 5-6 |
| Peso muerto rumano | 3 | 8 |
| Prensa de piernas | 3 | 10-12 |
| Curl femoral sentado | 3 | 10-12 |
| Elevación de talones de pie | 4 | 10-12 |
| Elevación de piernas en silla romana | 3 | 12 |

**Día 4 · Empuje B**

| Ejercicio | Series | Reps |
|---|---|---|
| Press inclinado con barra | 4 | 8 |
| Press con mancuernas | 3 | 10 |
| Press Arnold | 3 | 10 |
| Cruce de poleas | 3 | 12-15 |
| Elevaciones laterales en polea | 3 | 15 ×lado |
| Press francés | 3 | 10 |

**Día 5 · Jalón B**

| Ejercicio | Series | Reps |
|---|---|---|
| Jalón con agarre abierto | 4 | 10 |
| Remo en T | 4 | 8-10 |
| Remo con mancuerna | 3 | 10 ×lado |
| Rear delt en máquina | 3 | 15 |
| Curl inclinado con mancuernas | 3 | 12 |
| Curl bayesiano en polea | 3 | 12 |

**Día 6 · Pierna B**

| Ejercicio | Series | Reps |
|---|---|---|
| Sentadilla en Smith | 4 | 6-8 |
| Hip thrust libre | 4 | 8-10 |
| Sentadilla búlgara | 3 | 10 ×lado |
| Curl femoral acostado | 3 | 12 |
| Extensión de cuádriceps | 3 | 15 |
| Elevación de talones sentado | 3 | 15 |

### C7 · Push/Pull/Legs Glúteo (6 días)
Tonificar, músculo · Pierna · 75 min · Evita: rodilla, hombro, espalda. Cuatro días de pierna
(dos de glúteo, uno de cuádriceps, uno de femoral) y dos de tren superior.

**Día 1 · Glúteo A**

| Ejercicio | Series | Reps |
|---|---|---|
| Hip thrust libre | 5 | 6-8 |
| Peso muerto rumano | 4 | 8 |
| Sentadilla búlgara | 3 | 10 ×lado |
| Abductores en máquina | 4 | 15 |
| Patada de glúteo en polea | 3 | 12 ×lado |

**Día 2 · Empuje**

| Ejercicio | Series | Reps |
|---|---|---|
| Press con mancuernas | 4 | 8 |
| Press militar con mancuernas | 3 | 10 |
| Press inclinado con mancuernas | 3 | 10 |
| Elevaciones laterales | 4 | 15 |
| Extensión de tríceps con cuerda | 3 | 12 |

**Día 3 · Cuádriceps**

| Ejercicio | Series | Reps |
|---|---|---|
| Sentadilla con barra | 4 | 6-8 |
| Prensa de piernas | 3 | 10-12 |
| Zancadas con mancuernas | 3 | 10 ×lado |
| Extensión de cuádriceps | 3 | 15 |
| Elevación de talones de pie | 4 | 12 |
| Plancha | 3 | 45 s |

**Día 4 · Jalón**

| Ejercicio | Series | Reps |
|---|---|---|
| Dominadas | 4 | 6-8 |
| Remo con barra | 3 | 8 |
| Jalón con triángulo | 3 | 10 |
| Face pull | 3 | 15 |
| Curl con mancuernas | 3 | 10 |
| Curl martillo | 2 | 12 |

**Día 5 · Glúteo B**

| Ejercicio | Series | Reps |
|---|---|---|
| Peso muerto sumo | 4 | 5-6 |
| Hip thrust en máquina de barras | 3 | 10-12 |
| Prensa con pies abiertos | 3 | 12 |
| Abductores en máquina | 3 | 15 |
| Patada de glúteo en máquina | 3 | 15 ×lado |

**Día 6 · Femoral y core**

| Ejercicio | Series | Reps |
|---|---|---|
| Curl femoral acostado | 4 | 10-12 |
| Peso muerto con piernas rígidas | 3 | 10 |
| Curl femoral sentado | 3 | 12 |
| Swing con kettlebell | 3 | 15 |
| Plancha lateral | 3 | 40 s ×lado |
| Crunch en polea | 3 | 12 |

---

## Principales (sesiones largas)

Las que más se recomiendan. Son de sesión larga (75–90 min, 7–8 ejercicios por día) y equilibradas, así que
le sirven a cualquier objetivo y a cualquier tiempo por sesión: en la recomendación solo cuentan el nivel y los
días (y, como todas, las molestias). B13 (Pierna ×3) además es la principal para quien elige "Pierna y glúteo"
y la que más se les recomienda a las mujeres.

### A7 · Full Body (3 días)
Principal · Principiante · 90 min · Evita: rodilla, hombro. Todo en máquina y polea, para aprender bien la técnica con sesiones completas. Descanso 90 s.

**Día 1 · Cuerpo completo A**

| Ejercicio | Series | Reps |
|---|---|---|
| Prensa de piernas | 3 | 10-12 |
| Press de pecho en máquina neutro | 3 | 10-12 |
| Jalón al pecho | 3 | 10-12 |
| Curl femoral sentado | 3 | 12 |
| Press militar en máquina | 3 | 10-12 |
| Remo sentado en polea | 3 | 12 |
| Elevación de talones sentado | 3 | 15 |
| Crunch en máquina | 3 | 15 |

**Día 2 · Cuerpo completo B**

| Ejercicio | Series | Reps |
|---|---|---|
| Hip thrust en máquina de discos | 3 | 10-12 |
| Remo en máquina | 3 | 10-12 |
| Pec deck | 3 | 12 |
| Extensión de cuádriceps | 3 | 12-15 |
| Jalón con triángulo | 3 | 12 |
| Elevaciones laterales | 3 | 15 |
| Curl en polea | 2 | 12 |
| Extensión de tríceps con cuerda | 2 | 12 |

**Día 3 · Cuerpo completo C**

| Ejercicio | Series | Reps |
|---|---|---|
| Sentadilla hack en máquina | 3 | 10 |
| Press inclinado con mancuernas | 3 | 10-12 |
| Remo sentado en polea | 3 | 10-12 |
| Curl femoral acostado | 3 | 12 |
| Abductores en máquina | 3 | 15 |
| Face pull | 3 | 15 |
| Plancha | 3 | 30 s |

### A8 · Upper/Lower (4 días)
Principal · Principiante · 90 min · Evita: rodilla, hombro. Dos días de tren superior y dos de inferior, con máquinas y poleas. Descanso 90 s.

**Día 1 · Superior A**

| Ejercicio | Series | Reps |
|---|---|---|
| Press de pecho en máquina neutro | 3 | 10 |
| Jalón al pecho | 3 | 10 |
| Press militar en máquina | 3 | 10 |
| Remo en máquina | 3 | 10 |
| Pec deck | 3 | 12 |
| Elevaciones laterales | 3 | 15 |
| Curl en polea | 3 | 12 |
| Extensión de tríceps con cuerda | 3 | 12 |

**Día 2 · Inferior A**

| Ejercicio | Series | Reps |
|---|---|---|
| Prensa de piernas | 4 | 10 |
| Curl femoral sentado | 3 | 12 |
| Hip thrust en máquina de discos | 3 | 10 |
| Extensión de cuádriceps | 3 | 12-15 |
| Abductores en máquina | 3 | 15 |
| Elevación de talones sentado | 3 | 15 |
| Crunch en máquina | 3 | 15 |

**Día 3 · Superior B**

| Ejercicio | Series | Reps |
|---|---|---|
| Press inclinado con mancuernas | 3 | 10 |
| Remo sentado en polea | 3 | 10 |
| Jalón con triángulo | 3 | 10 |
| Aperturas en polea media | 3 | 12 |
| Face pull | 3 | 15 |
| Elevaciones laterales en polea | 3 | 15 ×lado |
| Curl martillo | 3 | 12 |
| Extensión de tríceps trasnuca en polea | 3 | 12 |

**Día 4 · Inferior B**

| Ejercicio | Series | Reps |
|---|---|---|
| Sentadilla hack en máquina | 4 | 10 |
| Curl femoral acostado | 3 | 12 |
| Hip thrust en máquina de barras | 3 | 12 |
| Prensa con pies abiertos | 3 | 12 |
| Aductores en máquina | 3 | 15 |
| Pantorrilla en prensa | 3 | 15 |
| Plancha | 3 | 30 s |

### A9 · Push/Pull/Legs (3 días)
Principal · Principiante · 90 min · Evita: rodilla, hombro. Empuje, jalón y pierna una vez por semana, con máquinas. Descanso 90 s.

**Día 1 · Empuje**

| Ejercicio | Series | Reps |
|---|---|---|
| Press de pecho en máquina neutro | 3 | 10 |
| Press militar en máquina | 3 | 10 |
| Press inclinado con mancuernas | 3 | 10-12 |
| Pec deck | 3 | 12 |
| Elevaciones laterales | 3 | 15 |
| Extensión de tríceps con cuerda | 3 | 12 |
| Press francés | 3 | 10-12 |

**Día 2 · Jalón**

| Ejercicio | Series | Reps |
|---|---|---|
| Jalón al pecho | 3 | 10 |
| Remo en máquina | 3 | 10 |
| Remo sentado en polea | 3 | 12 |
| Jalón con triángulo | 3 | 12 |
| Face pull | 3 | 15 |
| Curl en polea | 3 | 12 |
| Curl martillo | 3 | 12 |

**Día 3 · Pierna**

| Ejercicio | Series | Reps |
|---|---|---|
| Prensa de piernas | 4 | 10 |
| Curl femoral sentado | 3 | 12 |
| Hip thrust en máquina de discos | 3 | 10-12 |
| Extensión de cuádriceps | 3 | 12-15 |
| Abductores en máquina | 3 | 15 |
| Elevación de talones sentado | 3 | 15 |
| Crunch en máquina | 3 | 15 |

### B8 · Upper/Lower (4 días)
Principal · Intermedio · 90 min · Evita: rodilla, hombro, espalda. Días A más pesados (6–8 reps, 2 min) y días B de volumen (10–15 reps, 60–90 s).

**Día 1 · Superior A**

| Ejercicio | Series | Reps |
|---|---|---|
| Press de banca | 4 | 6-8 |
| Remo con barra | 4 | 6-8 |
| Press militar con mancuernas | 3 | 8-10 |
| Jalón al pecho | 3 | 8-10 |
| Press inclinado con mancuernas | 3 | 10 |
| Elevaciones laterales | 3 | 12-15 |
| Curl con barra Z | 3 | 10 |
| Extensión de tríceps con cuerda | 3 | 10 |

**Día 2 · Inferior A**

| Ejercicio | Series | Reps |
|---|---|---|
| Sentadilla en Smith | 4 | 6-8 |
| Peso muerto rumano | 4 | 8 |
| Prensa de piernas | 3 | 10-12 |
| Curl femoral sentado | 3 | 10-12 |
| Hip thrust libre | 3 | 10 |
| Elevación de talones de pie | 4 | 12 |
| Crunch en polea | 3 | 12 |

**Día 3 · Superior B**

| Ejercicio | Series | Reps |
|---|---|---|
| Press inclinado con barra | 4 | 8-10 |
| Jalón con triángulo | 4 | 10 |
| Remo con mancuerna | 3 | 10 ×lado |
| Aperturas en polea media | 3 | 12-15 |
| Face pull | 3 | 15 |
| Elevaciones laterales en polea | 3 | 15 ×lado |
| Curl inclinado con mancuernas | 3 | 12 |
| Extensión de tríceps trasnuca en polea | 3 | 12 |

**Día 4 · Inferior B**

| Ejercicio | Series | Reps |
|---|---|---|
| Hip thrust libre | 4 | 8-10 |
| Sentadilla búlgara | 3 | 10 ×lado |
| Sentadilla hack en máquina | 3 | 10-12 |
| Curl femoral acostado | 3 | 12 |
| Extensión de cuádriceps | 3 | 12-15 |
| Abductores en máquina | 3 | 15 |
| Elevación de talones sentado | 3 | 15 |
| Plancha | 3 | 45 s |

### B9 · Push/Pull/Legs (3 días)
Principal · Intermedio · 90 min · Evita: rodilla, hombro, espalda. Cada día un patrón completo, con el ejercicio pesado al inicio (2 min) y accesorios con 90 s.

**Día 1 · Empuje**

| Ejercicio | Series | Reps |
|---|---|---|
| Press de banca | 4 | 6-8 |
| Press militar con mancuernas | 3 | 8-10 |
| Press inclinado con mancuernas | 3 | 10 |
| Cruce de poleas | 3 | 12-15 |
| Elevaciones laterales | 4 | 12-15 |
| Fondos de tríceps en paralelas | 3 | 8-10 |
| Extensión de tríceps con cuerda | 3 | 12 |

**Día 2 · Jalón**

| Ejercicio | Series | Reps |
|---|---|---|
| Remo con barra | 4 | 6-8 |
| Dominadas asistidas | 4 | 8-10 |
| Remo sentado en polea | 3 | 10-12 |
| Jalón con triángulo | 3 | 10-12 |
| Face pull | 3 | 15 |
| Curl con barra Z | 3 | 10 |
| Curl martillo | 3 | 12 |

**Día 3 · Pierna**

| Ejercicio | Series | Reps |
|---|---|---|
| Sentadilla en Smith | 4 | 6-8 |
| Peso muerto rumano | 4 | 8 |
| Prensa de piernas | 3 | 10-12 |
| Hip thrust libre | 3 | 10 |
| Curl femoral sentado | 3 | 12 |
| Extensión de cuádriceps | 3 | 12-15 |
| Elevación de talones de pie | 4 | 12 |
| Crunch en polea | 3 | 12 |

### B10 · PPL + Upper/Lower (5 días)
Principal · Intermedio · 90 min · Evita: rodilla, hombro, espalda. Empuje, jalón y pierna, y luego un día de superior y uno de inferior: cada músculo casi dos veces por semana.

**Día 1 · Empuje**

| Ejercicio | Series | Reps |
|---|---|---|
| Press de banca | 4 | 6-8 |
| Press militar con mancuernas | 3 | 8-10 |
| Press inclinado con mancuernas | 3 | 10 |
| Pec deck | 3 | 12-15 |
| Elevaciones laterales | 4 | 12-15 |
| Extensión de tríceps con cuerda | 3 | 12 |
| Press francés | 3 | 10 |

**Día 2 · Jalón**

| Ejercicio | Series | Reps |
|---|---|---|
| Dominadas asistidas | 4 | 8-10 |
| Remo con barra | 4 | 8 |
| Remo con mancuerna | 3 | 10 ×lado |
| Pullover en polea | 3 | 12 |
| Face pull | 3 | 15 |
| Curl con mancuernas | 3 | 10-12 |
| Curl martillo | 3 | 12 |

**Día 3 · Pierna**

| Ejercicio | Series | Reps |
|---|---|---|
| Sentadilla en Smith | 4 | 6-8 |
| Peso muerto rumano | 4 | 8 |
| Prensa de piernas | 3 | 12 |
| Curl femoral acostado | 3 | 12 |
| Extensión de cuádriceps | 3 | 12-15 |
| Elevación de talones de pie | 4 | 12 |
| Plancha | 3 | 45 s |

**Día 4 · Superior**

| Ejercicio | Series | Reps |
|---|---|---|
| Press inclinado con barra | 4 | 8-10 |
| Jalón al pecho | 4 | 10 |
| Remo sentado en polea | 3 | 10-12 |
| Press Arnold | 3 | 10 |
| Aperturas en polea media | 3 | 12-15 |
| Rear delt en máquina | 3 | 15 |
| Curl inclinado con mancuernas | 3 | 12 |
| Extensión de tríceps trasnuca en polea | 3 | 12 |

**Día 5 · Inferior**

| Ejercicio | Series | Reps |
|---|---|---|
| Hip thrust libre | 4 | 8-10 |
| Sentadilla búlgara | 3 | 10 ×lado |
| Sentadilla hack en máquina | 3 | 10-12 |
| Curl femoral sentado | 3 | 12 |
| Abductores en máquina | 3 | 15 |
| Elevación de talones sentado | 3 | 15 |
| Crunch en polea | 3 | 12 |

### B11 · Arnold Split (3 días)
Principal · Intermedio · 90 min · Evita: rodilla, hombro, espalda. El split de Arnold en su versión de 3 días: pecho con espalda, hombro con brazos y pierna.

**Día 1 · Pecho y espalda**

| Ejercicio | Series | Reps |
|---|---|---|
| Press de banca | 4 | 6-8 |
| Remo con barra | 4 | 6-8 |
| Press inclinado con mancuernas | 3 | 8-10 |
| Jalón con agarre abierto | 3 | 10 |
| Aperturas con mancuernas | 3 | 12 |
| Remo sentado en polea | 3 | 10-12 |
| Pullover en polea | 3 | 12 |
| Crunch en polea | 3 | 12 |

**Día 2 · Hombro y brazos**

| Ejercicio | Series | Reps |
|---|---|---|
| Press militar con mancuernas | 4 | 8-10 |
| Elevaciones laterales | 4 | 12-15 |
| Pájaros | 3 | 15 |
| Curl con barra Z | 3 | 10 |
| Press francés | 3 | 10 |
| Curl martillo | 3 | 12 |
| Extensión de tríceps con cuerda | 3 | 12 |
| Encogimientos con mancuernas | 3 | 12 |

**Día 3 · Pierna**

| Ejercicio | Series | Reps |
|---|---|---|
| Sentadilla en Smith | 4 | 6-8 |
| Peso muerto rumano | 4 | 8 |
| Prensa de piernas | 3 | 10-12 |
| Curl femoral acostado | 3 | 12 |
| Extensión de cuádriceps | 3 | 12-15 |
| Hip thrust libre | 3 | 10 |
| Elevación de talones de pie | 4 | 12 |

### B12 · Push/Pull/Legs ×2 (6 días)
Principal · Intermedio · 90 min · Evita: rodilla, hombro, espalda. Empuje, jalón y pierna dos veces por semana: días A con peso libre y días B con más máquina y volumen.

**Día 1 · Empuje A**

| Ejercicio | Series | Reps |
|---|---|---|
| Press de banca | 4 | 6-8 |
| Press militar con mancuernas | 3 | 8-10 |
| Press inclinado con mancuernas | 3 | 10 |
| Elevaciones laterales | 4 | 12-15 |
| Fondos de tríceps en paralelas | 3 | 8-10 |
| Extensión de tríceps con cuerda | 3 | 12 |

**Día 2 · Jalón A**

| Ejercicio | Series | Reps |
|---|---|---|
| Remo con barra | 4 | 6-8 |
| Dominadas asistidas | 4 | 8-10 |
| Remo sentado en polea | 3 | 10-12 |
| Face pull | 3 | 15 |
| Curl con barra Z | 3 | 10 |
| Curl martillo | 3 | 12 |

**Día 3 · Pierna A**

| Ejercicio | Series | Reps |
|---|---|---|
| Sentadilla en Smith | 4 | 6-8 |
| Peso muerto rumano | 4 | 8 |
| Prensa de piernas | 3 | 10-12 |
| Curl femoral sentado | 3 | 12 |
| Elevación de talones de pie | 4 | 12 |
| Crunch en polea | 3 | 12 |

**Día 4 · Empuje B**

| Ejercicio | Series | Reps |
|---|---|---|
| Press inclinado con barra | 4 | 8-10 |
| Press de pecho en máquina neutro | 3 | 10-12 |
| Press Arnold | 3 | 10 |
| Cruce de poleas | 3 | 12-15 |
| Elevaciones laterales en polea | 3 | 15 ×lado |
| Extensión de tríceps trasnuca en polea | 3 | 12 |

**Día 5 · Jalón B**

| Ejercicio | Series | Reps |
|---|---|---|
| Jalón con agarre abierto | 4 | 10 |
| Remo con mancuerna | 3 | 10 ×lado |
| Remo en máquina | 3 | 12 |
| Pullover en polea | 3 | 12 |
| Rear delt en máquina | 3 | 15 |
| Curl inclinado con mancuernas | 3 | 12 |

**Día 6 · Pierna B**

| Ejercicio | Series | Reps |
|---|---|---|
| Hip thrust libre | 4 | 8-10 |
| Sentadilla búlgara | 3 | 10 ×lado |
| Sentadilla hack en máquina | 3 | 10-12 |
| Curl femoral acostado | 3 | 12 |
| Extensión de cuádriceps | 3 | 15 |
| Elevación de talones sentado | 3 | 15 |

### B13 · Pierna ×3 (5 días)
Principal · Intermedio · 90 min · Evita: rodilla, hombro, espalda. Tres días de pierna a la semana: cuádriceps y pantorrilla el lunes, glúteo y femoral el miércoles y pierna completa el viernes; martes y jueves, tren superior.

**Día 1 · Cuádriceps y pantorrilla**

| Ejercicio | Series | Reps |
|---|---|---|
| Sentadilla hack en máquina | 4 | 8-10 |
| Prensa de piernas | 4 | 10-12 |
| Sentadilla búlgara | 3 | 10 ×lado |
| Extensión de cuádriceps | 3 | 12-15 |
| Aductores en máquina | 3 | 15 |
| Elevación de talones de pie | 4 | 12 |
| Elevación de talones sentado | 3 | 15 |

**Día 2 · Pecho, hombro y tríceps**

| Ejercicio | Series | Reps |
|---|---|---|
| Press inclinado con mancuernas | 4 | 8-10 |
| Press militar con mancuernas | 3 | 8-10 |
| Press de pecho en máquina neutro | 3 | 10-12 |
| Elevaciones laterales | 4 | 12-15 |
| Pec deck | 3 | 12-15 |
| Extensión de tríceps con cuerda | 3 | 12 |
| Press francés | 3 | 10-12 |

**Día 3 · Glúteo y femoral**

| Ejercicio | Series | Reps |
|---|---|---|
| Hip thrust libre | 4 | 8-10 |
| Peso muerto rumano | 4 | 8-10 |
| Curl femoral acostado | 3 | 10-12 |
| Abductores en máquina | 4 | 15 |
| Patada de glúteo en polea | 3 | 12-15 ×lado |
| Curl femoral sentado | 3 | 12 |
| Plancha lateral | 3 | 30 s ×lado |

**Día 4 · Espalda y bíceps**

| Ejercicio | Series | Reps |
|---|---|---|
| Jalón al pecho | 4 | 8-10 |
| Remo con mancuerna | 3 | 10 ×lado |
| Remo sentado en polea | 3 | 10-12 |
| Jalón con triángulo | 3 | 12 |
| Face pull | 3 | 15 |
| Curl con mancuernas | 3 | 10-12 |
| Curl martillo | 3 | 12 |

**Día 5 · Pierna completa**

| Ejercicio | Series | Reps |
|---|---|---|
| Sentadilla en Smith | 4 | 8 |
| Hip thrust en máquina de barras | 3 | 10-12 |
| Zancadas caminando | 3 | 12 ×lado |
| Prensa con pies abiertos | 3 | 12 |
| Curl femoral sentado | 3 | 12 |
| Abductores en máquina | 3 | 15 |
| Elevación de talones sentado | 3 | 15 |

### C8 · Arnold Split (6 días)
Principal · Avanzado · 90 min · Evita: rodilla, hombro, espalda. El original de Arnold: pecho con espalda, hombro con brazos y pierna, dos veces por semana. Días A pesados, días B de volumen.

**Día 1 · Pecho y espalda A**

| Ejercicio | Series | Reps |
|---|---|---|
| Press de banca | 4 | 5-6 |
| Dominadas | 4 | 6-8 |
| Press inclinado con mancuernas | 3 | 8-10 |
| Remo con barra | 4 | 8 |
| Aperturas con mancuernas | 3 | 12 |
| Pullover en polea | 3 | 12 |
| Elevación de piernas en silla romana | 3 | 12 |

**Día 2 · Hombro y brazos A**

| Ejercicio | Series | Reps |
|---|---|---|
| Press militar | 4 | 5-6 |
| Elevaciones laterales | 4 | 12-15 |
| Pájaros | 3 | 15 |
| Curl con barra | 4 | 8 |
| Fondos de tríceps en paralelas | 4 | 8-10 |
| Curl martillo | 3 | 12 |
| Press francés | 3 | 10 |

**Día 3 · Pierna A**

| Ejercicio | Series | Reps |
|---|---|---|
| Sentadilla con barra | 4 | 5-6 |
| Peso muerto rumano | 4 | 8 |
| Prensa de piernas | 3 | 10-12 |
| Curl femoral sentado | 3 | 10-12 |
| Elevación de talones de pie | 4 | 10-12 |
| Crunch en polea | 3 | 12 |

**Día 4 · Pecho y espalda B**

| Ejercicio | Series | Reps |
|---|---|---|
| Press inclinado con barra | 4 | 6-8 |
| Remo en T | 4 | 8 |
| Fondos para pecho | 3 | 8-10 |
| Jalón con agarre abierto | 3 | 10 |
| Cruce de poleas | 3 | 12-15 |
| Remo con mancuerna | 3 | 10 ×lado |
| Plancha | 3 | 45 s |

**Día 5 · Hombro y brazos B**

| Ejercicio | Series | Reps |
|---|---|---|
| Press Arnold | 4 | 8-10 |
| Elevación lateral unilateral en polea | 3 | 15 ×lado |
| Rear delt en máquina | 3 | 15 |
| Curl inclinado con mancuernas | 3 | 10-12 |
| Extensión de tríceps trasnuca en polea | 3 | 12 |
| Curl bayesiano en polea | 3 | 12 |
| Extensión de tríceps con cuerda | 3 | 12 |
| Encogimientos con barra | 3 | 10 |

**Día 6 · Pierna B**

| Ejercicio | Series | Reps |
|---|---|---|
| Peso muerto | 4 | 4-5 |
| Sentadilla en Smith | 3 | 6-8 |
| Sentadilla búlgara | 3 | 8-10 ×lado |
| Hip thrust libre | 3 | 8-10 |
| Extensión de cuádriceps | 3 | 12-15 |
| Curl femoral acostado | 3 | 12 |
| Elevación de talones sentado | 3 | 15 |

### C9 · PPL + Upper/Lower (5 días)
Principal · Avanzado · 90 min · Evita: rodilla, hombro, espalda. Empuje, jalón y pierna pesados, y luego superior e inferior de volumen. Descanso 2–3 min en compuestos.

**Día 1 · Empuje**

| Ejercicio | Series | Reps |
|---|---|---|
| Press de banca | 4 | 5-6 |
| Press militar | 3 | 6-8 |
| Press inclinado con mancuernas | 3 | 8-10 |
| Cruce de poleas | 3 | 12-15 |
| Elevaciones laterales | 4 | 12-15 |
| Fondos de tríceps en paralelas | 3 | 8-10 |
| Extensión de tríceps con cuerda | 3 | 12 |

**Día 2 · Jalón**

| Ejercicio | Series | Reps |
|---|---|---|
| Peso muerto | 4 | 4-5 |
| Dominadas | 4 | 6-8 |
| Remo con barra | 3 | 8 |
| Remo sentado en polea | 3 | 10-12 |
| Face pull | 3 | 15 |
| Curl con barra | 3 | 8-10 |
| Curl martillo | 3 | 12 |

**Día 3 · Pierna**

| Ejercicio | Series | Reps |
|---|---|---|
| Sentadilla con barra | 4 | 5-6 |
| Peso muerto rumano | 3 | 8 |
| Prensa de piernas | 3 | 10-12 |
| Curl femoral sentado | 3 | 10-12 |
| Extensión de cuádriceps | 3 | 12-15 |
| Elevación de talones de pie | 4 | 10-12 |
| Elevación de piernas en silla romana | 3 | 12 |

**Día 4 · Superior**

| Ejercicio | Series | Reps |
|---|---|---|
| Press inclinado con barra | 4 | 6-8 |
| Remo en T | 4 | 8 |
| Press Arnold | 3 | 10 |
| Jalón con agarre abierto | 3 | 10 |
| Aperturas en polea media | 3 | 12-15 |
| Rear delt en máquina | 3 | 15 |
| Curl inclinado con mancuernas | 3 | 12 |
| Press francés | 3 | 10 |

**Día 5 · Inferior**

| Ejercicio | Series | Reps |
|---|---|---|
| Sentadilla en Smith | 4 | 6-8 |
| Hip thrust libre | 4 | 8-10 |
| Sentadilla búlgara | 3 | 8-10 ×lado |
| Curl femoral acostado | 3 | 12 |
| Abductores en máquina | 3 | 15 |
| Elevación de talones sentado | 3 | 15 |
| Crunch en polea | 3 | 12 |

### C10 · Upper/Lower (4 días)
Principal · Avanzado · 90 min · Evita: rodilla, hombro, espalda. Compuestos pesados (5–8 reps, 2–3 min) al inicio de cada día y bastante volumen de accesorios.

**Día 1 · Superior A**

| Ejercicio | Series | Reps |
|---|---|---|
| Press de banca | 4 | 5-6 |
| Remo con barra | 4 | 6-8 |
| Press militar | 3 | 6-8 |
| Dominadas | 3 | 6-8 |
| Press inclinado con mancuernas | 3 | 8-10 |
| Elevaciones laterales | 4 | 12-15 |
| Curl con barra | 3 | 8-10 |
| Fondos de tríceps en paralelas | 3 | 8-10 |

**Día 2 · Inferior A**

| Ejercicio | Series | Reps |
|---|---|---|
| Sentadilla con barra | 4 | 5-6 |
| Peso muerto rumano | 4 | 6-8 |
| Prensa de piernas | 3 | 10 |
| Curl femoral sentado | 3 | 10-12 |
| Elevación de talones de pie | 4 | 10-12 |
| Elevación de piernas en silla romana | 3 | 12 |

**Día 3 · Superior B**

| Ejercicio | Series | Reps |
|---|---|---|
| Press inclinado con barra | 4 | 8 |
| Remo en T | 4 | 8-10 |
| Press Arnold | 3 | 10 |
| Jalón con agarre abierto | 3 | 10 |
| Cruce de poleas | 3 | 12-15 |
| Face pull | 3 | 15 |
| Curl inclinado con mancuernas | 3 | 12 |
| Extensión de tríceps trasnuca en polea | 3 | 12 |

**Día 4 · Inferior B**

| Ejercicio | Series | Reps |
|---|---|---|
| Peso muerto | 4 | 4-5 |
| Sentadilla búlgara | 3 | 8-10 ×lado |
| Hip thrust libre | 4 | 8-10 |
| Extensión de cuádriceps | 3 | 12-15 |
| Curl femoral acostado | 3 | 12 |
| Elevación de talones sentado | 3 | 15 |
| Plancha | 3 | 45 s |

---

## Cuidan la rodilla (principales)

Para quien marca molestia de rodilla: siguen la estructura que toca según los días (3 → PPL,
4 → Upper/Lower ×2, 5 → Legs + Push/Pull, 6 → Arnold), pero sin los ejercicios más lesivos para
la rodilla: sentadilla libre, hack, frontal, saltos ni zancadas caminando. El cuádriceps sí se
trabaja, con lo que suele tolerarse bien: extensión de cuádriceps con peso moderado, prensa
ligera con rango corto (sin bajar de 90°) y sentadilla búlgara ligera una vez por semana. El
resto de la pierna va desde la cadera (hip thrust, curl femoral, abductores, patadas de glúteo).
Si un ejercicio de cuádriceps molesta, se baja el peso o el rango, o se quita. Tampoco
cargan la columna (sin peso muerto, buenos días ni remo con barra): el remo va con apoyo de
pecho o en máquina. Solo llevan "evita: hombro" por el press por encima de la cabeza.

Llevan la etiqueta `cuida: rodilla`: a quien marcó rodilla le suman, y a quien no, le restan un
punto para que primero le salga la versión normal.

### B14 · Push/Pull/Legs R (3 días)
Principal · Intermedio · 90 min · Evita: hombro. Empuje, jalón y pierna sin los ejercicios más lesivos para la rodilla. Cuádriceps con extensión, prensa ligera con rango corto (sin bajar de 90°) y búlgara ligera; si molesta, se baja el peso o se quita.

**Día 1 · Empuje**

| Ejercicio | Series | Reps |
|---|---|---|
| Press de banca | 4 | 6-8 |
| Press inclinado con mancuernas | 3 | 8-10 |
| Press militar en máquina | 3 | 8-10 |
| Pec deck | 3 | 12-15 |
| Elevaciones laterales | 4 | 12-15 |
| Extensión de tríceps con cuerda | 3 | 12 |
| Press francés | 3 | 10 |

**Día 2 · Jalón**

| Ejercicio | Series | Reps |
|---|---|---|
| Dominadas asistidas | 4 | 8-10 |
| Remo en máquina | 4 | 8-10 |
| Remo sentado en polea | 3 | 10-12 |
| Pullover en polea | 3 | 12 |
| Face pull | 3 | 15 |
| Curl con mancuernas | 3 | 10-12 |
| Curl martillo | 3 | 12 |

**Día 3 · Pierna**

| Ejercicio | Series | Reps |
|---|---|---|
| Hip thrust libre | 4 | 8-10 |
| Prensa de piernas | 3 | 12-15 |
| Curl femoral acostado | 4 | 10-12 |
| Sentadilla búlgara | 2 | 10 ×lado |
| Extensión de cuádriceps | 3 | 12-15 |
| Abductores en máquina | 3 | 15 |
| Elevación de talones sentado | 4 | 15 |
| Plancha | 3 | 30-45 s |

### B15 · Upper/Lower R (4 días)
Principal · Intermedio · 90 min · Evita: hombro. Superior e inferior dos veces por semana; días A más pesados (6–10 reps) y días B de volumen (10–15 reps). Inferior sin los ejercicios más lesivos para la rodilla. Cuádriceps con extensión, prensa ligera con rango corto (sin bajar de 90°) y búlgara ligera; si molesta, se baja el peso o se quita.

**Día 1 · Superior A**

| Ejercicio | Series | Reps |
|---|---|---|
| Press de banca | 4 | 6-8 |
| Remo en máquina | 4 | 6-8 |
| Press militar en máquina | 3 | 8-10 |
| Jalón al pecho | 3 | 8-10 |
| Elevaciones laterales | 3 | 12-15 |
| Curl con barra Z | 3 | 10 |
| Press francés | 3 | 10 |

**Día 2 · Inferior A**

| Ejercicio | Series | Reps |
|---|---|---|
| Hip thrust libre | 4 | 6-8 |
| Sentadilla búlgara | 3 | 10 ×lado |
| Curl femoral acostado | 4 | 8-10 |
| Extensión de cuádriceps | 3 | 12-15 |
| Abductores en máquina | 3 | 15 |
| Elevación de talones sentado | 4 | 12 |
| Plancha | 3 | 45 s |

**Día 3 · Superior B**

| Ejercicio | Series | Reps |
|---|---|---|
| Press inclinado con mancuernas | 4 | 10-12 |
| Remo en máquina | 4 | 10-12 |
| Jalón con triángulo | 3 | 12 |
| Aperturas en polea media | 3 | 12-15 |
| Rear delt en máquina | 3 | 15 |
| Curl inclinado con mancuernas | 3 | 12 |
| Extensión de tríceps con cuerda | 3 | 12-15 |

**Día 4 · Inferior B**

| Ejercicio | Series | Reps |
|---|---|---|
| Prensa de piernas | 3 | 12-15 |
| Hip thrust en máquina de discos | 4 | 10-12 |
| Curl femoral sentado | 4 | 12 |
| Extensión de cuádriceps | 3 | 15 |
| Patada de glúteo en máquina | 3 | 15 ×lado |
| Elevación de talones sentado | 3 | 15-20 |
| Crunch en polea | 3 | 12 |

### B16 · Legs + Push/Pull R (5 días)
Principal · Intermedio · 90 min · Evita: hombro. Pierna, empuje, pierna, jalón y pierna: tres días de pierna sin los ejercicios más lesivos para la rodilla, alternados con dos de tren superior. Cuádriceps con extensión, prensa ligera con rango corto (sin bajar de 90°) y búlgara ligera; si molesta, se baja el peso o se quita.

**Día 1 · Glúteo y cuádriceps**

| Ejercicio | Series | Reps |
|---|---|---|
| Hip thrust libre | 4 | 8-10 |
| Sentadilla búlgara | 3 | 10 ×lado |
| Extensión de cuádriceps | 3 | 12-15 |
| Patada de glúteo en máquina | 3 | 12 ×lado |
| Abductores en máquina | 3 | 15 |
| Elevación de talones sentado | 4 | 15 |
| Crunch en máquina | 3 | 15 |
| Elevación de piernas colgado | 3 | 10-12 |

**Día 2 · Pecho, Hombro y Tríceps**

| Ejercicio | Series | Reps |
|---|---|---|
| Press de pecho en máquina neutro | 4 | 8-10 |
| Press inclinado con mancuernas | 3 | 8-10 |
| Press militar en máquina | 3 | 8-10 |
| Pec deck | 3 | 12-15 |
| Elevaciones laterales | 4 | 12-15 |
| Extensión de tríceps con cuerda | 3 | 12 |
| Copa trasnuca a 2 manos | 3 | 10 |

**Día 3 · Femoral, Glúteo y Abdomen**

| Ejercicio | Series | Reps |
|---|---|---|
| Curl femoral acostado | 4 | 8-10 |
| Hip thrust en máquina de discos | 4 | 10-12 |
| Curl femoral parado en polea | 3 | 12 ×lado |
| Patada de glúteo en polea | 3 | 15 ×lado |
| Aductores en máquina | 3 | 15 |
| Plancha | 3 | 45 s | b1 |
| Abdominales completos | 3 | 15 | b1 |

**Día 4 · Espalda y Bíceps**

| Ejercicio | Series | Reps |
|---|---|---|
| Jalón con agarre abierto | 4 | 8-10 |
| Remo en máquina | 4 | 8-10 |
| Remo sentado en polea | 3 | 10-12 |
| Pullover en polea | 3 | 12 |
| Face pull | 3 | 15 |
| Curl con mancuernas | 3 | 10-12 |
| Curl martillo | 3 | 12 |

**Día 5 · Pierna completa**

| Ejercicio | Series | Reps |
|---|---|---|
| Prensa de piernas | 3 | 12-15 |
| Hip thrust en máquina de barras | 4 | 10-12 |
| Curl femoral acostado | 3 | 12-15 |
| Extensión de cuádriceps | 3 | 15 |
| Abductores en máquina | 3 | 15 |
| Elevación de talones sentado | 4 | 15-20 |
| Crunch en máquina | 3 | 15 |
| Elevación de piernas colgado | 3 | 10-12 |

### B17 · Arnold Split R (6 días)
Principal · Intermedio · 90 min · Evita: hombro. Pecho con espalda, hombro con brazos y pierna, dos veces por semana. Días A pesados, días B de volumen. Pierna sin los ejercicios más lesivos para la rodilla. Cuádriceps con extensión, prensa ligera con rango corto (sin bajar de 90°) y búlgara ligera; si molesta, se baja el peso o se quita.

**Día 1 · Pecho y espalda A**

| Ejercicio | Series | Reps |
|---|---|---|
| Press de banca | 4 | 6-8 |
| Remo en máquina | 4 | 6-8 |
| Press inclinado con mancuernas | 3 | 8-10 |
| Dominadas asistidas | 3 | 8-10 |
| Pec deck | 3 | 12 |
| Pullover en polea | 3 | 12 |

**Día 2 · Hombro y brazos A**

| Ejercicio | Series | Reps |
|---|---|---|
| Press militar en máquina | 4 | 6-8 |
| Elevaciones laterales | 4 | 12-15 |
| Rear delt en máquina | 3 | 15 |
| Curl con barra Z | 3 | 8-10 |
| Press francés | 3 | 8-10 |
| Curl martillo | 3 | 12 |
| Extensión de tríceps con cuerda | 3 | 12 |

**Día 3 · Pierna A**

| Ejercicio | Series | Reps |
|---|---|---|
| Hip thrust libre | 4 | 6-8 |
| Sentadilla búlgara | 3 | 10 ×lado |
| Curl femoral acostado | 4 | 8-10 |
| Extensión de cuádriceps | 3 | 12-15 |
| Abductores en máquina | 3 | 15 |
| Elevación de talones sentado | 4 | 12 |
| Plancha | 3 | 45 s |

**Día 4 · Pecho y espalda B**

| Ejercicio | Series | Reps |
|---|---|---|
| Press de pecho en máquina neutro | 4 | 10-12 |
| Jalón al pecho | 4 | 10-12 |
| Aperturas en polea media | 3 | 12-15 |
| Remo en máquina | 3 | 12 |
| Cruce de poleas | 3 | 15 |
| Remo sentado en polea | 3 | 12 |

**Día 5 · Hombro y brazos B**

| Ejercicio | Series | Reps |
|---|---|---|
| Press militar con mancuernas | 3 | 10-12 |
| Elevaciones laterales en polea | 4 | 15 ×lado |
| Face pull | 3 | 15 |
| Curl inclinado con mancuernas | 3 | 12 |
| Extensión de tríceps trasnuca en polea | 3 | 12 |
| Curl en polea | 3 | 15 |
| Extensión de tríceps con cuerda | 3 | 12-15 |

**Día 6 · Pierna B**

| Ejercicio | Series | Reps |
|---|---|---|
| Prensa de piernas | 3 | 12-15 |
| Hip thrust en máquina de discos | 4 | 12 |
| Curl femoral sentado | 4 | 12-15 |
| Extensión de cuádriceps | 3 | 15 |
| Patada de glúteo en polea | 3 | 15 ×lado |
| Elevación de talones sentado | 3 | 15-20 |
| Crunch en polea | 3 | 12 |

### B18 · Push/Pull/Legs H (3 días)
Principal · Intermedio · 90 min · Evita: rodilla, espalda. Empuje, jalón y pierna sin los ejercicios más lesivos para el hombro: nada de press por encima de la cabeza, fondos, remo al mentón ni extensiones trasnuca. Pecho en máquina y con mancuernas (codos a unos 45°, sin bajar de más), laterales ligeros hasta la altura del hombro y mucho hombro posterior; si molesta, se baja el peso o se quita.

**Día 1 · Empuje**

| Ejercicio | Series | Reps |
|---|---|---|
| Press de pecho en máquina neutro | 4 | 8-10 |
| Press con mancuernas | 3 | 8-10 |
| Aperturas en polea media | 3 | 12-15 |
| Elevaciones laterales en polea | 3 | 15 ×lado |
| Face pull | 3 | 15 |
| Extensión de tríceps con cuerda | 3 | 12 |
| Patada de tríceps | 3 | 12 ×lado |

**Día 2 · Jalón**

| Ejercicio | Series | Reps |
|---|---|---|
| Remo en máquina | 4 | 8-10 |
| Jalón con triángulo | 4 | 8-10 |
| Remo con mancuerna | 3 | 10 ×lado |
| Remo sentado en polea | 3 | 12 |
| Rear delt en máquina | 3 | 15 |
| Curl con mancuernas | 3 | 10-12 |
| Curl martillo | 3 | 12 |

**Día 3 · Pierna**

| Ejercicio | Series | Reps |
|---|---|---|
| Prensa de piernas | 4 | 8-10 |
| Peso muerto rumano con mancuernas | 3 | 8-10 |
| Sentadilla búlgara | 3 | 10 ×lado |
| Curl femoral acostado | 3 | 10-12 |
| Hip thrust en máquina de discos | 3 | 10-12 |
| Extensión de cuádriceps | 3 | 12-15 |
| Elevación de talones sentado | 4 | 15 |
| Crunch en polea | 3 | 12 |

### B19 · Upper/Lower H (4 días)
Principal · Intermedio · 90 min · Evita: rodilla, espalda. Superior e inferior dos veces por semana; días A más pesados (6–10 reps) y días B de volumen (10–15 reps). Superior sin los ejercicios más lesivos para el hombro: nada de press por encima de la cabeza, fondos, remo al mentón ni extensiones trasnuca. Pecho en máquina y con mancuernas, jalón con agarre cerrado o supino, laterales ligeros y mucho hombro posterior; si molesta, se baja el peso o se quita.

**Día 1 · Superior A**

| Ejercicio | Series | Reps |
|---|---|---|
| Press de pecho en máquina neutro | 4 | 6-8 |
| Remo en máquina | 4 | 6-8 |
| Press con mancuernas | 3 | 8-10 |
| Jalón con triángulo | 3 | 8-10 |
| Elevaciones laterales | 3 | 12-15 |
| Curl con barra Z | 3 | 10 |
| Extensión de tríceps con cuerda | 3 | 10-12 |

**Día 2 · Inferior A**

| Ejercicio | Series | Reps |
|---|---|---|
| Prensa de piernas | 4 | 6-8 |
| Peso muerto rumano con mancuernas | 4 | 8-10 |
| Sentadilla búlgara | 3 | 10 ×lado |
| Curl femoral acostado | 3 | 10-12 |
| Elevación de talones sentado | 4 | 12 |
| Crunch en polea | 3 | 12 |

**Día 3 · Superior B**

| Ejercicio | Series | Reps |
|---|---|---|
| Press inclinado con mancuernas | 4 | 10-12 |
| Remo sentado en polea | 4 | 10-12 |
| Jalón al pecho supino | 3 | 12 |
| Aperturas en polea media | 3 | 12-15 |
| Face pull | 3 | 15 |
| Curl en polea | 3 | 12-15 |
| Patada de tríceps | 3 | 12 ×lado |

**Día 4 · Inferior B**

| Ejercicio | Series | Reps |
|---|---|---|
| Sentadilla hack en máquina | 3 | 10-12 |
| Hip thrust en máquina de discos | 4 | 10-12 |
| Curl femoral sentado | 4 | 12 |
| Extensión de cuádriceps | 3 | 15 |
| Abductores en máquina | 3 | 15 |
| Elevación de talones sentado | 3 | 15-20 |
| Crunch en máquina | 3 | 15 |

### B20 · Legs + Push/Pull H (5 días)
Principal · Intermedio · 90 min · Evita: rodilla, espalda. Pierna, empuje, pierna, jalón y pierna: tres días de pierna alternados con dos de tren superior sin los ejercicios más lesivos para el hombro (nada de press por encima de la cabeza, fondos, remo al mentón ni extensiones trasnuca). Pecho en máquina y con mancuernas, laterales ligeros y mucho hombro posterior; si molesta, se baja el peso o se quita.

**Día 1 · Glúteo y cuádriceps**

| Ejercicio | Series | Reps |
|---|---|---|
| Hip thrust en máquina de discos | 4 | 8-10 |
| Sentadilla hack en máquina | 3 | 10-12 |
| Sentadilla búlgara | 3 | 10 ×lado |
| Extensión de cuádriceps | 3 | 12-15 |
| Abductores en máquina | 3 | 15 |
| Elevación de talones sentado | 4 | 15 |
| Crunch en polea | 3 | 12 |

**Día 2 · Empuje**

| Ejercicio | Series | Reps |
|---|---|---|
| Press de pecho en máquina neutro | 4 | 6-8 |
| Press inclinado con mancuernas | 3 | 8-10 |
| Aperturas en polea media | 3 | 12-15 |
| Elevaciones laterales en polea | 4 | 15 ×lado |
| Face pull | 3 | 15 |
| Extensión de tríceps con cuerda | 3 | 12 |
| Patada de tríceps | 3 | 12 ×lado |

**Día 3 · Femoral**

| Ejercicio | Series | Reps |
|---|---|---|
| Peso muerto rumano con mancuernas | 4 | 8-10 |
| Curl femoral acostado | 4 | 10-12 |
| Hip thrust libre | 3 | 10-12 |
| Curl femoral parado en polea | 3 | 12 ×lado |
| Aductores en máquina | 3 | 15 |
| Crunch en máquina | 3 | 15 |

**Día 4 · Jalón**

| Ejercicio | Series | Reps |
|---|---|---|
| Remo en máquina | 4 | 8-10 |
| Jalón con triángulo | 4 | 8-10 |
| Remo con mancuerna | 3 | 10 ×lado |
| Remo sentado en polea | 3 | 12 |
| Rear delt en máquina | 3 | 15 |
| Curl con mancuernas | 3 | 10-12 |
| Curl martillo | 3 | 12 |

**Día 5 · Pierna completa**

| Ejercicio | Series | Reps |
|---|---|---|
| Prensa de piernas | 4 | 8-10 |
| Hip thrust en máquina de discos | 4 | 10-12 |
| Curl femoral sentado | 3 | 12-15 |
| Extensión de cuádriceps | 3 | 15 |
| Abductores en máquina | 3 | 15 |
| Elevación de talones sentado | 4 | 15-20 |
| Crunch en polea | 3 | 12 |

### B21 · Arnold Split H (6 días)
Principal · Intermedio · 90 min · Evita: rodilla, espalda. Pecho con espalda, hombro con brazos y pierna, dos veces por semana. Días A pesados, días B de volumen. El día de hombro no lleva press por encima de la cabeza: laterales ligeros hasta la altura del hombro y mucho hombro posterior. Sin fondos, remo al mentón ni extensiones trasnuca; si molesta, se baja el peso o se quita.

**Día 1 · Pecho y espalda A**

| Ejercicio | Series | Reps |
|---|---|---|
| Press de pecho en máquina neutro | 4 | 6-8 |
| Remo en máquina | 4 | 6-8 |
| Press inclinado con mancuernas | 3 | 8-10 |
| Jalón con triángulo | 3 | 8-10 |
| Aperturas en polea media | 3 | 12 |
| Remo con mancuerna | 3 | 10 ×lado |

**Día 2 · Hombro y brazos A**

| Ejercicio | Series | Reps |
|---|---|---|
| Elevaciones laterales en polea | 4 | 15 ×lado |
| Rear delt en máquina | 3 | 15 |
| Face pull | 3 | 15 |
| Curl con barra Z | 3 | 8-10 |
| Extensión de tríceps con cuerda | 3 | 10-12 |
| Curl martillo | 3 | 12 |
| Patada de tríceps | 3 | 12 ×lado |

**Día 3 · Pierna A**

| Ejercicio | Series | Reps |
|---|---|---|
| Prensa de piernas | 4 | 6-8 |
| Peso muerto rumano con mancuernas | 4 | 8-10 |
| Sentadilla búlgara | 3 | 10 ×lado |
| Curl femoral acostado | 3 | 10-12 |
| Extensión de cuádriceps | 3 | 12-15 |
| Elevación de talones sentado | 4 | 12 |
| Crunch en polea | 3 | 12 |

**Día 4 · Pecho y espalda B**

| Ejercicio | Series | Reps |
|---|---|---|
| Press con mancuernas | 4 | 10-12 |
| Jalón al pecho supino | 4 | 10-12 |
| Pec deck | 3 | 12-15 |
| Remo sentado en polea | 3 | 12 |
| Remo con mancuerna | 3 | 12 ×lado |
| Rear delt en máquina | 3 | 15 |

**Día 5 · Hombro y brazos B**

| Ejercicio | Series | Reps |
|---|---|---|
| Elevaciones laterales | 3 | 12-15 |
| Deltoide posterior unilateral en polea | 3 | 15 ×lado |
| Face pull | 3 | 15 |
| Curl en polea | 3 | 12-15 |
| Extensión de tríceps con cuerda | 3 | 12-15 |
| Curl concentrado | 3 | 12 ×lado |
| Patada de tríceps | 3 | 12 ×lado |

**Día 6 · Pierna B**

| Ejercicio | Series | Reps |
|---|---|---|
| Sentadilla hack en máquina | 3 | 10-12 |
| Hip thrust en máquina de discos | 4 | 12 |
| Curl femoral sentado | 4 | 12-15 |
| Extensión de cuádriceps | 3 | 15 |
| Patada de glúteo en polea | 3 | 15 ×lado |
| Elevación de talones sentado | 3 | 15-20 |
| Crunch en máquina | 3 | 15 |

### B22 · Push/Pull/Legs E (3 días)
Principal · Intermedio · 90 min · Evita: rodilla, hombro. Empuje, jalón y pierna sin carga sobre la columna: nada de barra en la espalda, peso muerto con barra ni remo inclinado. Remos con apoyo, belt squat y prensa sin despegar la cadera del respaldo. Bisagra solo con peso muerto rumano con mancuernas ligero y la espalda neutra; si molesta, se baja el peso o se quita.

**Día 1 · Empuje**

| Ejercicio | Series | Reps |
|---|---|---|
| Press de pecho en máquina neutro | 4 | 6-8 |
| Press inclinado con mancuernas | 3 | 8-10 |
| Press militar en máquina | 3 | 8-10 |
| Pec deck | 3 | 12-15 |
| Elevaciones laterales | 4 | 12-15 |
| Extensión de tríceps con cuerda | 3 | 12 |
| Press francés | 3 | 10 |

**Día 2 · Jalón**

| Ejercicio | Series | Reps |
|---|---|---|
| Jalón al pecho | 4 | 8-10 |
| Remo en máquina | 4 | 8-10 |
| Remo sentado en polea | 3 | 10-12 |
| Pullover en polea | 3 | 12 |
| Face pull | 3 | 15 |
| Curl con mancuernas | 3 | 10-12 |
| Curl martillo | 3 | 12 |

**Día 3 · Pierna**

| Ejercicio | Series | Reps |
|---|---|---|
| Belt squat | 4 | 8-10 |
| Hip thrust en máquina de discos | 4 | 8-10 |
| Curl femoral acostado | 4 | 10-12 |
| Peso muerto rumano con mancuernas | 2 | 10-12 |
| Extensión de cuádriceps | 3 | 12-15 |
| Abductores en máquina | 3 | 15 |
| Elevación de talones sentado | 4 | 15 |
| Plancha | 3 | 30-45 s |

### B23 · Upper/Lower E (4 días)
Principal · Intermedio · 90 min · Evita: rodilla, hombro. Superior e inferior dos veces por semana; días A más pesados (6–10 reps) y días B de volumen (10–15 reps). Sin carga sobre la columna: nada de barra en la espalda, peso muerto con barra ni remo inclinado. Remos con apoyo, belt squat y prensa sin despegar la cadera del respaldo. Bisagra y sentadilla solo con mancuernas ligeras y la espalda neutra; si molesta, se baja el peso o se quita.

**Día 1 · Superior A**

| Ejercicio | Series | Reps |
|---|---|---|
| Press de pecho en máquina neutro | 4 | 6-8 |
| Remo en máquina | 4 | 6-8 |
| Press militar en máquina | 3 | 8-10 |
| Jalón al pecho | 3 | 8-10 |
| Elevaciones laterales | 3 | 12-15 |
| Curl con barra Z | 3 | 10 |
| Press francés | 3 | 10 |

**Día 2 · Inferior A**

| Ejercicio | Series | Reps |
|---|---|---|
| Belt squat | 4 | 6-8 |
| Curl femoral acostado | 4 | 8-10 |
| Hip thrust en máquina de discos | 3 | 10-12 |
| Extensión de cuádriceps | 3 | 12-15 |
| Abductores en máquina | 3 | 15 |
| Elevación de talones sentado | 4 | 12 |
| Plancha | 3 | 45 s |

**Día 3 · Superior B**

| Ejercicio | Series | Reps |
|---|---|---|
| Press inclinado con mancuernas | 4 | 10-12 |
| Remo sentado en polea | 4 | 10-12 |
| Jalón con triángulo | 3 | 12 |
| Aperturas en polea media | 3 | 12-15 |
| Rear delt en máquina | 3 | 15 |
| Curl inclinado con mancuernas | 3 | 12 |
| Extensión de tríceps con cuerda | 3 | 12-15 |

**Día 4 · Inferior B**

| Ejercicio | Series | Reps |
|---|---|---|
| Prensa de piernas | 3 | 12-15 |
| Sentadilla goblet | 2 | 10-12 |
| Curl femoral sentado | 4 | 12 |
| Peso muerto rumano con mancuernas | 2 | 10-12 |
| Patada de glúteo en máquina | 3 | 15 ×lado |
| Elevación de talones sentado | 3 | 15-20 |
| Plancha lateral | 3 | 30 s ×lado |

### B24 · Legs + Push/Pull E (5 días)
Principal · Intermedio · 90 min · Evita: rodilla, hombro. Pierna, empuje, pierna, jalón y pierna: tres días de pierna sin carga sobre la columna (nada de barra en la espalda, peso muerto con barra ni remo inclinado), alternados con dos de tren superior con remos con apoyo. Belt squat y prensa sin despegar la cadera del respaldo; bisagra y sentadilla solo con mancuernas ligeras y la espalda neutra; si molesta, se baja el peso o se quita.

**Día 1 · Glúteo y cuádriceps**

| Ejercicio | Series | Reps |
|---|---|---|
| Hip thrust en máquina de discos | 4 | 8-10 |
| Belt squat | 3 | 10-12 |
| Sentadilla búlgara | 3 | 10 ×lado |
| Extensión de cuádriceps | 3 | 12-15 |
| Patada de glúteo en máquina | 3 | 12 ×lado |
| Elevación de talones sentado | 4 | 15 |
| Plancha | 3 | 30-45 s |

**Día 2 · Empuje**

| Ejercicio | Series | Reps |
|---|---|---|
| Press de pecho en máquina neutro | 4 | 6-8 |
| Press inclinado con mancuernas | 3 | 8-10 |
| Press militar en máquina | 3 | 8-10 |
| Pec deck | 3 | 12-15 |
| Elevaciones laterales | 4 | 12-15 |
| Extensión de tríceps con cuerda | 3 | 12 |
| Press francés | 3 | 10-12 |

**Día 3 · Femoral**

| Ejercicio | Series | Reps |
|---|---|---|
| Curl femoral acostado | 4 | 8-10 |
| Hip thrust en máquina de discos | 4 | 10-12 |
| Peso muerto rumano con mancuernas | 2 | 10-12 |
| Curl femoral parado en polea | 3 | 12 ×lado |
| Aductores en máquina | 3 | 15 |
| Plancha lateral | 3 | 30 s ×lado |

**Día 4 · Jalón**

| Ejercicio | Series | Reps |
|---|---|---|
| Jalón al pecho | 4 | 8-10 |
| Remo en máquina | 4 | 8-10 |
| Remo sentado en polea | 3 | 10-12 |
| Pullover en polea | 3 | 12 |
| Face pull | 3 | 15 |
| Curl con mancuernas | 3 | 10-12 |
| Curl martillo | 3 | 12 |

**Día 5 · Pierna completa**

| Ejercicio | Series | Reps |
|---|---|---|
| Prensa de piernas | 3 | 12-15 |
| Sentadilla goblet | 2 | 10-12 |
| Curl femoral sentado | 3 | 12-15 |
| Extensión de cuádriceps | 3 | 15 |
| Abductores en máquina | 3 | 15 |
| Elevación de talones sentado | 4 | 15-20 |
| Plancha | 3 | 45 s |

### B25 · Arnold Split E (6 días)
Principal · Intermedio · 90 min · Evita: rodilla, hombro. Pecho con espalda, hombro con brazos y pierna, dos veces por semana. Días A pesados, días B de volumen. Sin carga sobre la columna: nada de barra en la espalda, peso muerto con barra ni remo inclinado; press de hombro sentado con respaldo y remos con apoyo. Belt squat y prensa sin despegar la cadera del respaldo; bisagra y sentadilla solo con mancuernas ligeras y la espalda neutra; si molesta, se baja el peso o se quita.

**Día 1 · Pecho y espalda A**

| Ejercicio | Series | Reps |
|---|---|---|
| Press de pecho en máquina neutro | 4 | 6-8 |
| Remo en máquina | 4 | 6-8 |
| Press inclinado con mancuernas | 3 | 8-10 |
| Jalón al pecho | 3 | 8-10 |
| Pec deck | 3 | 12 |
| Pullover en polea | 3 | 12 |

**Día 2 · Hombro y brazos A**

| Ejercicio | Series | Reps |
|---|---|---|
| Press militar en máquina | 4 | 6-8 |
| Elevaciones laterales | 4 | 12-15 |
| Rear delt en máquina | 3 | 15 |
| Curl con barra Z | 3 | 8-10 |
| Press francés | 3 | 8-10 |
| Curl martillo | 3 | 12 |
| Extensión de tríceps con cuerda | 3 | 12 |

**Día 3 · Pierna A**

| Ejercicio | Series | Reps |
|---|---|---|
| Belt squat | 4 | 6-8 |
| Hip thrust en máquina de discos | 4 | 8-10 |
| Curl femoral acostado | 4 | 8-10 |
| Extensión de cuádriceps | 3 | 12-15 |
| Abductores en máquina | 3 | 15 |
| Elevación de talones sentado | 4 | 12 |
| Plancha | 3 | 45 s |

**Día 4 · Pecho y espalda B**

| Ejercicio | Series | Reps |
|---|---|---|
| Press con mancuernas | 4 | 10-12 |
| Jalón con triángulo | 4 | 10-12 |
| Aperturas en polea media | 3 | 12-15 |
| Remo sentado en polea | 3 | 12 |
| Cruce de poleas | 3 | 15 |
| Remo en máquina | 3 | 12 |

**Día 5 · Hombro y brazos B**

| Ejercicio | Series | Reps |
|---|---|---|
| Press militar con mancuernas | 3 | 10-12 |
| Elevaciones laterales en polea | 4 | 15 ×lado |
| Face pull | 3 | 15 |
| Curl inclinado con mancuernas | 3 | 12 |
| Extensión de tríceps trasnuca en polea | 3 | 12 |
| Curl en polea | 3 | 15 |
| Extensión de tríceps con cuerda | 3 | 12-15 |

**Día 6 · Pierna B**

| Ejercicio | Series | Reps |
|---|---|---|
| Prensa de piernas | 3 | 12-15 |
| Sentadilla goblet | 2 | 10-12 |
| Curl femoral sentado | 4 | 12-15 |
| Peso muerto rumano con mancuernas | 2 | 10-12 |
| Patada de glúteo en polea | 3 | 15 ×lado |
| Elevación de talones sentado | 3 | 15-20 |
| Plancha lateral | 3 | 30 s ×lado |
