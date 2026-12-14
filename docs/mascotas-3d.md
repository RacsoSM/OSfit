# Cómo crear una mascota 3D para OSfit

Guía del proceso con el que se hizo el gato naranja: modelado en Blender con scripts, compresión y
conexión con la web de las clientas.

## Qué se necesita

- Blender 5.3 (`C:\Program Files\Blender Foundation\Blender 5.3\blender.exe`). No se abre su
  ventana: todo se arma corriendo scripts de Python.
- Python 3 para comprimir.
- La carpeta de modelado `Desktop\modelos3D` (no está en git; conviene respaldarla):
  - `gatos\gatos.py`: las piezas comunes (formas, pintura, ojos, pelo, estudio de fotos) y los
    colores del gato (`COLORES`).
  - `gatos\chibi_final.py`: el gato sentado, sus huesos y sus animaciones hechas en Blender.
  - `gatos\gato_pie.py`: el mismo gato de pie en cuatro patas.
  - `gatos\comprimir.py`: reduce el archivo para el celular.

## Estilo aprobado

- Chibi: cabeza enorme (casi igual de ancha y alta que el cuerpo es largo), patas cortas y gorditas.
- Ojos grandes con brillos, nariz chica rosa, boca pequeña, rubor, bigotes finos.
- Pelo corto hecho de mechones sueltos, peinado siguiendo el cuerpo; más largo en pecho, mejillas y
  cola; casi nada en las patitas.
- Colores pintados en el propio modelo (sin imágenes de textura): base, rayas, crema en hocico,
  pecho, patas y punta de cola, rosa dentro de las orejas.
- La cara del gato sentado y la del gato de pie salen del mismo código, para que sean idénticas.

## Medidas y huesos

El modelo mide unas 2.3 unidades de alto. En Blender el frente es -Y y arriba es Z; al exportar, el
frente queda en +Z y arriba en +Y. Todos los huesos apuntan hacia arriba con giro 0, así cada hueso
gira en los mismos ejes que el mundo (x positivo baja el frente; en las patas, negativo las lleva
hacia adelante).

Huesos del gato sentado: `raiz`, `cuerpo`, `cabeza`, `oreja_i`, `oreja_d`, `pata_i`, `pata_d`,
`pie_i`, `pie_d`, `cola1` a `cola4`, `ojos_abiertos`, `ojos_feliz`, `ojos_dormido`, `boca_abierta`.

Huesos del gato de pie (los nombres tienen que ser exactamente estos; la web los busca):
`raiz`, `cadera`, `torso`, `cuello`, `cabeza`, `oreja_i`, `oreja_d`, `pata_di`, `pata_dd` (adelante
izquierda y derecha), `pata_ti`, `pata_td` (atrás), `cola1` a `cola4`, `ojos_abiertos`,
`ojos_feliz`, `ojos_dormido`, `boca_abierta`.

La cabeza del gato de pie es una pieza aparte del cuerpo: así puede quedarse derecha cuando el
cuerpo rueda, sin torcerse el cuello.

## Animaciones

Sentado (hechas en Blender, a 30 cuadros por segundo): `reposo`, `festeja`, `caricia`, `duerme`.

De pie (hechas en la web, en `web/src/mascotas3d/gatoAnim.ts`): `camina` (cuatro tiempos), `corre`
(galope), `olfatea`, `persigue` (su cola), `juega` (manotazos), `caza` (acecho y salto), `rasca`,
`estira`, `sacude`, `panza`, `rueda` (perros), `grune`. La actividad `sienta` usa el gato sentado.

Los juguetes (ovillo, ratón, pelota, hueso, bola de navidad y mariposa) no son parte del modelo: los
pone la app (`juguetes.ts`). Una vista previa que no los incluya no los va a mostrar.

## Pasos para una mascota nueva

1. Crear su carpeta, por ejemplo `modelos3D\siames`.
2. Un script corto que cambie los colores y la carpeta de salida y llame a los del gato:

```python
import os, sys
sys.path.insert(0, r"C:\Users\Usuario\Desktop\modelos3D\gatos")
import gatos as g
import chibi_final as c
g.COLORES.update(base=0xE9DCC8, oscuro=0xC9B49A, raya=0x6B4A36)  # ejemplo
c.SALIDA = os.path.dirname(os.path.abspath(__file__))  # para no pisar los archivos del naranja
os.makedirs(os.path.join(c.SALIDA, "poses"), exist_ok=True)
c.main("todo")
```

   Para el gato de pie es igual, importando `gato_pie` y llamando `gato_pie.main(True)`.
   Si cambia la forma (perro, reno), se copian los scripts a su carpeta y se cambian ahí las piezas,
   conservando los nombres de huesos.
3. Correrlos:

```powershell
& "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --factory-startup --python mi_gato.py
```

4. Revisar las fotos de la carpeta `poses` y ajustar hasta que guste.
5. Comprimir los dos archivos:

```powershell
python ..\gatos\comprimir.py gato_chibi_final.glb gato_chibi_movil.glb
```

```powershell
python ..\gatos\comprimir.py gato_pie.glb gato_pie_movil.glb
```

   Sale un `.glb.gz` de unos 1.5 MB por cada uno. Solo lo descarga quien tiene esa mascota.
6. Enseñar una vista previa y esperar la aprobación antes de subirlo.

## Conectarla a la web

1. Copiar los dos `.glb.gz` a `web/public/mascotas/` con nombres
   `gato-<raza>-sentado-v1.glb.gz` y `gato-<raza>-pie-v1.glb.gz`. Si se cambia un modelo ya
   publicado, subir el número (`-v2`): los celulares guardan el anterior.
2. Agregar la raza en `web/src/mascotas3d/gatoModelos.ts`:

```ts
siames: { sentado: "/mascotas/gato-siames-sentado-v1.glb.gz", pie: "/mascotas/gato-siames-pie-v1.glb.gz" },
```

   Si se mueve distinto (un perro, el reno), la entrada lleva además `posar` (su archivo de
   animaciones, con los mismos canales que `gatoAnim.ts`) y, si su cuerpo es de otro tamaño,
   `centro` y `echado` (altura del lomo de pie y echado).
3. En cuanto está en la tabla, la ven todas las clientas que tengan esa mascota. Por eso se prueba
   con una vista previa y se sube ya aprobada.
4. Agregar su miniatura y su silueta (`web/public/mascotas/<raza>.webp` y
   `web/public/mascotas/silueta/<raza>.webp`, 320x320). `gatos\miniatura.py` hace las del naranja y
   el golden y sirve de ejemplo.

## Pruebas y publicación

```powershell
cd web; npm test; npm run build
```

Una prueba revisa que cada mascota de la tienda tenga sus modelos y sus miniaturas, y otra que toda actividad tenga
animación. En Windows la prueba `hitItCuchillos` falla por los saltos de línea; en una copia limpia
del repo con `core.autocrlf=false` pasa.

```powershell
firebase deploy --only hosting --project osfit-cccfe
```

Después, en el celular: cerrar la app, volver a abrirla y tocar a la mascota varias veces para ver
las actividades.
