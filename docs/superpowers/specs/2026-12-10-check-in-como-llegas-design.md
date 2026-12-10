# Check-in "¿Cómo llegas hoy?" — diseño

Fecha: 2026-12-10. Aprobado por el entrenador en el hilo del proyecto (maqueta v2).

## Qué es

Antes de entrenar, la clienta toca una de tres caritas: **Cansado**, **Normal** o **Con energía**
(con sexo "M", "Cansada"). Con eso la app ajusta sola el peso sugerido de ese día, sin pedirle que
elija nada más, y muestra un aviso pequeño de unos 3 segundos arriba a la derecha, con el estilo
del aviso de avance de las misiones del Arcade. La idea viene de Whoop ("recovery").

Lo que el entrenador pidió y descartó, para que no se vuelva a proponer:

- Nada de varias preguntas (sueño, energía, dolor, molestia): "se puede hacer tedioso". Una sola.
- Nada de pantalla de resultado con "versión ligera / día normal": el ajuste es automático.
- No es una pestaña nueva: sale como ventana centrada al empezar a entrenar (primero fue una
  hoja desde abajo; el entrenador la pidió centrada).

## Cuándo sale

Al tocar "Empezar" en la tarjeta del día (Inicio) o "Iniciar entrenamiento" en Registro, si:

no hay un entrenamiento abierto (si lo hay, se continúa sin preguntar). Pregunta en **cada
entrenamiento nuevo**, no una vez al día: si borra el entrenamiento e inicia otro, vuelve a
preguntar (entrenador). La carita nueva pisa la de ese día.

Tocar una carita guarda la respuesta y arranca el entrenamiento. "Saltar" arranca sin tocar
nada: si ya había una carita ese día, esa sigue valiendo. Tocar fuera de la ventana la cierra
sin empezar.

## Cuánto ajusta (opción M1)

El peso sugerido es `mejor serie × RPE / 10` (`pesoSugerido.ts`). La carita solo mueve el RPE
objetivo de ese día:

| Carita | RPE del día | Aviso |
| --- | --- | --- |
| Cansado | objetivo de la semana − 2, nunca menos de 5 | "Se ha ajustado tu entrenamiento a tu estado actual" |
| Normal | sin cambio | "Tu rutina permanecerá como estaba planeada" |
| Con energía | objetivo + 0.5; en semana de descarga sin cambio | "Se ha ajustado tu entrenamiento a tu estado actual" |

Con "Normal" también sale aviso, con su propio texto (decisión del entrenador): así sabe que su
respuesta se tomó en cuenta. Con "Con energía" en descarga el peso no cambia, así que se usa el
texto de "Normal" para no decir algo falso.

Series, ejercicios y rutina no cambian. Con "Cansado" no se sugiere el intento de récord de la
semana de fuerza: no se empuja al máximo a quien llega cansada.

## Repercusiones

- **Rutina y ciclo:** nada. El día avanza y cuenta para la semana del ciclo como siempre.
- **"¿Qué tan pesado estuvo?":** la sugerencia de la tarjeta del día compara el promedio de la
  semana contra el objetivo. Cada reporte se corrige por el ajuste de su día
  (`esfuerzo + objetivo de la semana − objetivo de ese día`); si no, un día "Cansado" bien hecho
  (RPE 6) contaría como "muy ligero" y le sugeriría subir el peso.
- **Gamificación:** racha, medallas, ruleta, misiones y ranking igual. No da monedas.
- **Entrenador (Android):** la carita de color junto a la clienta en Tomar asistencia, y la de
  hoy (o la última) en su detalle. Push al entrenador cuando marca "Cansado" y su check-in
  anterior (de los últimos 7 días) también fue "Cansado": "dos días seguidos" son dos
  entrenamientos seguidos, no dos días de calendario, porque casi nadie entrena a diario. Un
  solo aviso por día aunque cambie la carita.

## Datos

`estadosDia/{clienteId}_{fecha}` (colección de primer nivel, como `cambiosDia`, para que la app
del entrenador la consulte por fecha en Tomar asistencia sin un collection group):

```
clienteId: string
fecha: "AAAA-MM-DD"   // la de Mazatlán del teléfono; el servidor acepta hoy o ayer
estado: "cansado" | "normal" | "energia"
actualizado: Timestamp
avisado?: boolean     // ya se mandó el push de dos seguidos
```

Lo escribe solo la función `guardarEstadoDia`. Ella lee los suyos (últimos 14 días) y el
entrenador todos. Índice compuesto `clienteId + fecha`. En el teléfono se apunta primero en
`localStorage` y se manda al volver la señal, igual que el esfuerzo (`esfuerzo.ts`).
