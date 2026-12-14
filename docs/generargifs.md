# Generar GIF propios para el banco de ejercicios

## Procedimiento para un ejercicio sin GIF (2026-12-02)

Todos los GIF del banco son animaciones de Gym visual (vía el dataset, ver abajo): mismo
muñeco, misma cámara, músculos que trabajan en rojo. Un ejercicio nuevo tiene que verse igual
que los demás, así que se intenta en este orden y se para en el primero que sirva:

1. **Buscar en el dataset.** Muchas veces ya está, con otro nombre en inglés.

   ```bash
   cd functions
   python3 -I scripts/gifsPropios/candidatos.py triceps overhead
   python3 -I scripts/gifsPropios/candidatos.py "one arm" dumbbell --max 20
   ```

   Lista las animaciones cuyo nombre trae todas las palabras (sin importar la "s" final:
   el dataset escribe "tricep" y "triceps") y deja en `scripts/salida/candidatos/` una hoja
   con sus dos poses ampliadas para elegir a ojo. Conviene probar varias combinaciones: el
   equipo (`dumbbell`, `cable`, `barbell`, `lever` = máquina), la postura (`seated`,
   `standing`, `lying`, `incline`) y el lado (`one arm`, `single`).

2. **Si una coincide** en equipo, postura, lado y movimiento, se usa tal cual: la entrada de
   la semilla lleva `"gifOrigen": "<id>"`. Las diferencias que no se distinguen a 180 px
   (el agarre exacto, la altura del asiento) no justifican editar.

3. **Si una se parece pero cambia algo visible** (una pierna en vez de dos, otra máquina en
   el fondo, otro ángulo del brazo), se **deriva**: se editan sus dos poses y se rehace el
   fundido. Es el caso de la prensa, abajo. Las ediciones que salen bien: borrar o duplicar
   una extremidad, cambiar una pieza de la máquina por otra del mismo dataset, mover un
   segmento rígido (antebrazo, mancuerna) rotándolo sobre su articulación. Las que no:
   cambiar la cámara o la postura de todo el cuerpo.

4. **Si dos animaciones juntas lo cubren** (el cuerpo de una y el banco o la máquina de
   otra, a la misma escala), se **componen** con el mismo método de capas del paso 3.

5. **Espejo.** Si existe solo del lado contrario y el lado importa, `Image.transpose(
   Image.FLIP_LEFT_RIGHT)` en cada cuadro. Ojo: el muñeco queda zurdo y la luz llega del otro
   lado; se nota poco.

6. **Si nada del dataset se parece: dibujarlo en estilo pictograma.** El entrenador lo
   aprobó (2026-12-02, "usa otro estilo que sea más fácil para ti de dibujar [...] lo
   usaremos para estos [ejercicios] donde no hay alguna referencia parecida") después de que
   el hip thrust en máquina derivado de 1409 y de 0058 no le convenció. Ver "Estilo
   pictograma", abajo. La entrada lleva `gifArchivo` + `"dibujado": true` (sin `derivadoDe`
   y sin atribución a Gym visual).

En todos los casos: la entrada va a `functions/semilla/ejercicios.json` (con `gifOrigen`, o
`gifArchivo` + `derivadoDe` si es derivado, o `gifArchivo` + `"dibujado": true`), se revisa que sus alias no choquen con los de
otro ejercicio, se prueba con `node scripts/cargarBancoEjercicios.mjs --prueba <id>` (deja el
`.webp` en `scripts/salida/` para verlo) y, aprobado, se carga sin `--prueba`.

### Estilo pictograma

Para lo que no tiene nada parecido en el dataset. No imita a Gym visual: es una figura tipo
maniquí y una máquina hechas de formas simples, dibujadas por código con
`scripts/gifsPropios/pictograma.py`.

- **Cuadro:** 180×180, fondo blanco, todo dibujado a ×4 y reducido (orillas suaves).
- **Figura:** de perfil; cuerpo gris claro con contorno oscuro; brazo y pierna del lado de
  atrás un poco más oscuros y corridos (3, −3) px; el músculo que trabaja en rojo
  (`MUSCULO`). Medidas de referencia: torso 44 px, muslo 36, pierna 34, brazo 24,
  antebrazo 22, cabeza de radio 8.
- **Máquina:** tubos de metal gris claro, cojines negros, pesas gris oscuro; lo que está
  detrás de la figura se dibuja antes que ella.
- **Movimiento:** por pose se dan pocos puntos (hombro, cadera o ángulo del torso, tobillos,
  manos) y `codo()` calcula rodillas y codos. `animar()` interpola: pose de abajo 0.5 s,
  9 cuadros de 70 ms con arranque y frenado suaves, pose de arriba 0.7 s, y de regreso.
- **Script por ejercicio:** una función `cuadro(t)` (t de 0 a 1) que arma el `Lienzo`; ver
  `hip_thrust_maquina.py` como plantilla. `--revision` deja las dos poses ampliadas.

### Muñeco en Blender (2026-12-14)

Para lo que no está en el dataset se puede renderizar en Blender un muñeco propio con el mismo
aspecto (gris, músculos en rojo, fondo blanco) y el movimiento continuo en vez de fundido.
El entrenador aprobó los tres primeros: `lagartijas-rodillas`, `press-pecho-maquina-prono` y
`encogimientos-polea`. La entrada lleva `gifArchivo` + `"dibujado": true` (no usa nada de Gym
visual). Los scripts están en `scripts/gifsPropios/blender/`: `muneco.py` (anatomía y escena),
`ejercicios.py` y `mas.py` (poses y máquinas), `armar.py` y `generar.py`. Después se sumaron
`elevacion-rodillas-maquina` y reemplazaron su pictograma `posterior-polea-unilateral` y
`hip-thrust-maquina`: al reemplazar un GIF ya publicado se pone `"gifVersion": 2` (o la
siguiente) en la semilla, para que los teléfonos no sigan mostrando el guardado. Las dos patadas
de glúteo de `mas.py` no se usan:

```bash
python3 -I scripts/gifsPropios/blender/generar.py
```

### Ejemplos

| Ejercicio | Resultado | Cómo |
|---|---|---|
| Extensión de tríceps trasnuca sentado unilateral con mancuerna | `gifOrigen: "1738"` | Paso 2: "dumbbell seated reverse grip one arm overhead tricep extension". Solo cambia el agarre, que no se distingue. Se movió aquí el alias "copa unilateral con mancuerna", que antes caía en la copa a dos manos. |
| Curl en polea alta a una mano | `gifOrigen: "0986"` | Paso 2: "band one arm overhead biceps curl". La liga se ve igual que los cables del dataset (línea oscura que se desvanece). Se probó también en pictograma; el entrenador prefirió esta. |
| Curl femoral de pie en polea | `derivadoDe: "0795"` | Se agregaron el cable a la polea baja y la tobillera negra, solo sobre el fondo (`femoral_parado_polea.py`). |
| Abductor en polea | `derivadoDe: "0168"` | Era aducción: se borró el cable, se dibujó del lado de adentro, se giró 11° más la pierna en la pose de arriba y el rojo pasó al glúteo medio (`abductor_polea.py`). |
| Peso muerto unilateral con mancuerna | `derivadoDe: "1757"` | Se borró la mancuerna de atrás en la pose de abajo; en la de arriba la tapa la de adelante (`peso_muerto_unilateral_una.py`). |
| Patada de glúteo en polea agachado | `dibujado: true` | Pictograma de perfil, manos en la torre (`patada_gluteo_agachado.py`). |
| Patada de glúteo en polea alta | `dibujado: true` | Pictograma de perfil: la pierna empieza arriba al frente y se baja estirada contra la polea alta (`patada_polea_alta.py`). |
| Deltoide posterior unilateral en polea | `dibujado: true` | Pictograma de espaldas; el brazo pasa por detrás del torso mientras va al frente. La cabeza de espaldas va sin nada al centro, para que no se lea como cara (`posterior_polea_unilateral.py`). |
| Elevaciones frontales con disco | `gifOrigen: "0834"` | La versión con mancuernas (0310) quedó como su propio ejercicio. |
| Curl bayesiano en polea | `gifArchivo`, derivado de 0190 | Paso 3: "cable one arm curl" tiene la polea enfrente. `scripts/gifsPropios/curl_bayesian.py` borra ese cable (rellenando el cuerpo que tapaba con la otra pose) y dibuja uno que sale hacia atrás, solo sobre el fondo para que quede detrás del cuerpo. El brazo no se movió hacia atrás. |
| Hip thrust en máquina | `gifArchivo`, dibujado | Paso 6: ni el puente de glúteo en el piso (1409) ni el hip thrust con barra en banco (0058) quedaban como la máquina (respaldo, asiento, plataforma alta para los pies, cojín en la cadera, torre de pesas). `scripts/gifsPropios/hip_thrust_maquina.py`, en estilo pictograma, de perfil como la foto del entrenador. Se le pasaron los alias "hip thrust en maquina" y "hip thrust maquina", que caían en `hip-thrust`. |
| Hip thrust en máquina de discos | `dibujado: true` | La figura de `hip_thrust_maquina.py` con una máquina de palancas y discos, vista desde arriba y adelante (proyección oblicua) para que se vean los discos de los dos lados (`hip_thrust_discos.py`). |
| Prensa en máquina | `gifArchivo`, derivado de 2611 | Paso 3: lo que sigue. |

Cómo se hizo el GIF de **Prensa en máquina** (`prensa-maquina`), y cómo repetirlo para otro
ejercicio que el dataset no trae. Hecho el 2026-10-17.

## El problema

Los GIF del banco salen de [`hasaneyldrm/exercises-dataset`](https://github.com/hasaneyldrm/exercises-dataset)
(animaciones © Gym visual, ver `docs/licencias/GymVisual.md`). Para la prensa horizontal
sentado en máquina de placas, la del gym, el dataset solo trae:

| id   | animación                         | por qué no sirve                        |
|------|-----------------------------------|-----------------------------------------|
| 2611 | prensa horizontal a **una** pierna | la otra pierna descansa en el escalón   |
| 2287 | prensa de palanca alternando      | otra máquina, piernas alternadas        |
| 0739 | prensa 45°                        | otra máquina (ya es `prensa` en el banco) |

## Lo que se intentó

1. **Canva:** no hizo falta. Genera imágenes fijas con otro estilo; no sirve para armar los
   cuadros de un movimiento con el muñeco de Gym visual.
2. **Dibujarlo desde cero en código** (Pillow, figura y máquina con cinemática de dos tramos
   para la pierna): el movimiento salía bien, pero se veía esquemático, tipo maniquí, al
   lado de los renders de Gym visual. Se descartó.
3. **Derivarlo de 2611**, que tiene la misma máquina horizontal: **es el que se usa.** Gym
   visual permite derivadas en su estilo (lo revisó el entrenador, 2026-10-17).

## Cómo está hecha una animación de Gym visual

Abriendo 2611 cuadro por cuadro (`convert 2611.gif -coalesce f%02d.png`, duraciones con
`identify -format "%T "`):

- 180×180, fondo blanco, **12 cuadros**.
- Solo hay **dos poses reales**: el cuadro 0 (rodillas flexionadas) y el 6 (piernas
  extendidas), de **1 s** cada una.
- Los otros 10 son un **fundido** entre las dos poses, de **0.1 s** cada uno (5 de ida y 5 de
  vuelta).
- Músculos que trabajan en rojo, el resto gris claro con sombreado suave, sin contorno duro.

Así que hacer un GIF en su estilo se reduce a **hacer bien dos imágenes** y repetir ese
fundido.

## El proceso, paso a paso

Todo está en `functions/scripts/gifsPropios/prensa_maquina.py`. Por cada pose:

### 1. Trazar las zonas a mano

Sobre una ampliación ×5–×10 del cuadro con cuadrícula cada 10 px (así se leen las
coordenadas), se trazan polígonos en píxeles del GIF de 180×180:

- `cerca`: la pierna que empuja (pie, espinilla, muslo rojo). En 2611 es la pierna
  **cercana**: su muslo tapa a la otra.
- `descansa`: la pierna que va al escalón; es la que se borra.
- `torso`: la persona a la derecha del muslo (torso, brazos, cabeza).
- `movil`: el asiento, que se desliza entre poses (en esta máquina se mueve el asiento y la
  plataforma queda fija).
- `caja`: el escalón negro, que la pierna que descansa tapa en las dos poses.

Con `--revision` el script deja una hoja con las guías dibujadas encima para comprobar que
los polígonos calzan.

### 2. Borrar la pierna que descansa

La máquina no se mueve entre poses, salvo el asiento. Lo que la pierna tapa en una pose se
copia de la otra pose, siempre que ahí no esté la persona (`cerca`, `descansa`, `torso`,
`movil` de la otra pose). Lo que queda tapado en las dos se pinta blanco, y el escalón se
repinta negro con `caja`.

### 3. Dibujar la pierna lejana

Es una copia de la pierna cercana, puesta detrás:

- **Desplazada `(7, -7)`** (atrás y arriba). Con 4 px se leía como un contorno doble, no como
  otra pierna; se probaron 4, 6, 8 y 9 px en una hoja comparativa y 7 fue el mejor.
- **Como silueta sólida**, no como recorte del polígono: los brillos casi blancos de la piel
  dejaban ver el fondo a través de la pierna. La silueta se saca con un umbral (`< 250`),
  un cierre morfológico (`MaxFilter` + `MinFilter`) y relleno de huecos (`floodfill` desde
  la esquina).
- **Oscurecida** (`× 0.8`) y con **sombra de contacto** (hasta 30 % más oscura) donde queda
  pegada a la cercana. Es como Gym visual distingue la pierna lejana.
- `recorte_lejos` redondea la rodilla lejana en la pose flexionada, que salía cuadrada
  porque heredaba la esquina del polígono de la cercana.

### 4. Volver a poner encima la pierna cercana y el torso

La pierna cercana se pega **por su silueta**. Pegarla por el polígono traía el fondo blanco
de encima de la espinilla y tapaba la pierna lejana; ese fue el error que hacía que "la
pierna de atrás se viera rara".

### 5. Animar

`Image.blend` entre las dos poses: pose A 1 s, 5 cuadros de fundido de 0.1 s, pose B 1 s,
5 de vuelta. Sale `functions/scripts/salida/propios/prensa-maquina.gif`.

## Subirlo a la app

1. **Generar el GIF**, desde `functions/` (necesita Pillow y numpy; baja 2611 del commit
   fijado del dataset):

   ```bash
   python3 -I scripts/gifsPropios/prensa_maquina.py --revision
   ```

   El GIF queda en `scripts/salida/propios/`, que está en `.gitignore`. Igual que los demás
   archivos de Gym visual, no se versiona; se puede regenerar idéntico con el script.

2. **La entrada en la semilla** (`functions/semilla/ejercicios.json`) lleva `gifArchivo` en
   vez de `gifOrigen`, y `derivadoDe` con el id de la animación de origen (la valida contra
   el dataset):

   ```json
   { "id": "prensa-maquina", "nombre": "Prensa en máquina",
     "alias": ["prensa en maquina", "prensa horizontal", "prensa sentado", "..."],
     "tipo": "peso", "grupo": "cuadriceps",
     "musculos": { "cuadriceps": 1, "gluteo": 1, "isquiotibiales": 0.5 },
     "gifArchivo": "prensa-maquina.gif", "derivadoDe": "2611" }
   ```

   Los alias no pueden repetirse entre ejercicios. "prensa en maquina" era de `prensa`
   (45°), y "prensa horizontal" y "prensa sentado" eran de `prensa-horizontal-una-pierna`;
   ahora son de `prensa-maquina`.

3. **Probar y cargar.** Los ejercicios cuyos alias cambiaron también se cargan, para que
   Firestore no se quede con los alias viejos:

   ```bash
   node scripts/cargarBancoEjercicios.mjs --prueba prensa prensa-horizontal-una-pierna prensa-maquina
   node scripts/cargarBancoEjercicios.mjs prensa prensa-horizontal-una-pierna prensa-maquina
   ```

   La carga lo convierte a WebP (de ~140 kB a ~38 kB), lo sube a
   `ejercicios/prensa-maquina.webp` en Storage y escribe `ejercicios/prensa-maquina` en
   Firestore con la atribución de Gym visual. La web y la app lo leen de ahí, así que no
   hace falta desplegar nada.

4. **Unidad en Registro:** la máquina es de placas, así que `prensa-maquina` está en
   `MAQUINAS_DE_BARRAS` (`web/src/barras.ts`) y abre en barras.

## Para hacer otro

1. Busca en `data/exercises.json` del dataset la animación más parecida (misma máquina y
   mismo ángulo) y ábrela cuadro por cuadro. Confirma que las poses son el 0 y el 6.
2. Copia `prensa_maquina.py` y cambia `URL_ORIGEN`, `ARCHIVO` y los polígonos de `POSES`.
   Si el cambio no es "una pierna → dos", cambia los pasos 2–4; lo demás (leer poses,
   fundido, revisión) se reusa tal cual.
3. Revisa con `--revision` y con ampliaciones de la zona editada. Los defectos que
   aparecieron aquí: restos de la pierna borrada en los bordes del polígono, piezas que se
   mueven entre poses (el asiento) usadas como fondo, y fondo blanco pegado encima de lo
   que debía verse.
4. Agrega la entrada con `gifArchivo` + `derivadoDe`, corre `--prueba` y luego la carga.
