"""Genera el GIF de "Tijeras" (abdomen), derivado de 2799.

El dataset no trae las tijeras de abdomen. El más parecido es 2799, "barbell sitted alternate
leg raise" (© Gym visual): sentado, el torso inclinado hacia atrás y las piernas estiradas
subiendo y bajando alternadas (pose 0 una arriba, pose 6 la otra), con una barra sostenida
arriba. Este script le quita la barra, pose por pose (ver `docs/generargifs.md`, paso 3,
"derivar"):

  1. borra los dos discos y la barra (están sobre el fondo, así que queda blanco), salvo el
     puño de adelante, que la agarra;
  2. la mano de atrás quedaba escondida detrás del disco: se le pone una copia del puño de
     adelante al final de su antebrazo.

Arriba del cuerpo las dos poses son idénticas, así que los recortes valen para ambas.

Uso, desde `functions/`:

    python3 -I scripts/gifsPropios/tijeras.py [--revision]

Deja `scripts/salida/propios/tijeras-abdomen.gif` (ignorada por git). Requiere Pillow y numpy.
"""
import io
import sys
import urllib.request
from pathlib import Path

import numpy as np
from PIL import Image

# GEMELO: `DATASET` en `scripts/bancoEjercicios.mjs`.
URL_ORIGEN = (
    "https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/"
    "7455efae41b330c265e7cd4b78dfa848e7ce5ebd/videos/2799-{}.gif"
)
SALIDA = Path(__file__).resolve().parent.parent / "salida" / "propios"
ARCHIVO = "tijeras-abdomen.gif"

DISCOS = [((28.0, 41.0), 21.5), ((80.0, 41.0), 18.0)]  # centro y radio (con su orilla)
BARRA = (8, 70, 37, 45)                                 # x0, x1, y0, y1
PUNO = (64, 34, 77, 53)        # el puño de adelante: x0, y0, x1, y1
PUNO_ATRAS = (-37, 13)
BARRA_EN_PUNO = (39, 42)  # filas de la barra dentro del puño         # dónde va su copia, corrida desde el original


def nombre_en_dataset() -> str:
    cache = Path(__file__).resolve().parent.parent / "salida" / "candidatos"
    for a in cache.glob("2799-*.gif"):
        return a.stem.split("-", 1)[1]
    import json
    with urllib.request.urlopen(URL_ORIGEN.rsplit("/videos/", 1)[0] + "/data/exercises.json") as r:
        e = next(x for x in json.load(r) if x["id"] == "2799")
    return Path(e["gif_url"]).stem.split("-", 1)[1]


def poses() -> dict[int, np.ndarray]:
    with urllib.request.urlopen(URL_ORIGEN.format(nombre_en_dataset())) as r:
        gif = Image.open(io.BytesIO(r.read()))
    res = {}
    for k in (0, 6):
        gif.seek(k)
        res[k] = np.asarray(gif.convert("RGB")).astype(float)
    return res


def mascara_puno(im: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    """El puño de adelante: sus píxeles claros (piel) y un contorno de un píxel alrededor.

    El contorno original no se puede separar del disco (los dos son gris oscuro), así que se
    le pone uno propio, gris medio, como las orillas finas de Gym visual.
    """
    x0, y0, x1, y1 = PUNO
    caja = np.zeros(im.shape[:2], bool); caja[y0:y1, x0:x1] = True
    gris = im.mean(axis=2)
    piel = caja & (gris > 105) & (gris < 246)
    # Cierre (crecer y encoger un píxel): tapa los brillos blancos de adentro del puño.
    def crecer(m):
        r = m.copy()
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                r |= np.roll(np.roll(m, dy, 0), dx, 1)
        return r
    piel = caja & ~crecer(~crecer(piel))
    fy0, fy1 = BARRA_EN_PUNO
    piel[fy0:fy1 + 1, x0:x1] |= piel[fy0 - 2, x0:x1] & piel[fy1 + 2, x0:x1]  # la ranura de la barra
    borde = np.zeros_like(piel)
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            borde |= np.roll(np.roll(piel, dy, 0), dx, 1)
    return piel, borde & ~piel


def quitar_barra(im: np.ndarray) -> np.ndarray:
    yy, xx = np.mgrid[0:180, 0:180]
    objeto = np.zeros(im.shape[:2], bool)
    for (cx, cy), r in DISCOS:
        objeto |= (xx - cx) ** 2 + (yy - cy) ** 2 <= r * r
    x0, x1, y0, y1 = BARRA
    objeto |= (xx >= x0) & (xx <= x1) & (yy >= y0) & (yy <= y1)
    piel, borde = mascara_puno(im)
    puno = piel | borde
    im = im.copy()
    fy0, fy1 = BARRA_EN_PUNO
    tono = np.median(im[piel & ((np.arange(180)[:, None] < fy0) | (np.arange(180)[:, None] > fy1))], axis=0)
    ranura = piel.copy(); ranura[:fy0] = False; ranura[fy1 + 1:] = False
    im[ranura & (im.mean(axis=2) < 150)] = tono
    im[borde] = (96, 96, 100)
    res = im.copy()
    borrar = objeto & ~puno & (yy < 60)
    res[borrar] = 255
    # Los antebrazos abajo del disco izquierdo sí son cuerpo: se recuperan del original.
    columnas = ((xx >= 26) & (xx <= 40)) | ((xx >= 56) & (xx <= 72))
    antebrazo = objeto & columnas & (yy >= 54) & (im.mean(axis=2) > 90)
    res[antebrazo] = im[antebrazo]
    # El puño de atrás: copia del de adelante.
    dx, dy = PUNO_ATRAS
    ys, xs = np.nonzero(puno)
    res[ys + dy, xs + dx] = im[ys, xs]
    return res


def animar(a: Image.Image, b: Image.Image) -> tuple[list[Image.Image], list[int]]:
    cuadros, tiempos = [a], [1000]
    for n in range(1, 6):
        cuadros.append(Image.blend(a, b, n / 6)); tiempos.append(100)
    cuadros.append(b); tiempos.append(1000)
    for n in range(1, 6):
        cuadros.append(Image.blend(b, a, n / 6)); tiempos.append(100)
    return cuadros, tiempos


def main() -> None:
    hechas = {k: Image.fromarray(np.clip(quitar_barra(im), 0, 255).astype(np.uint8)) for k, im in poses().items()}
    cuadros, tiempos = animar(hechas[0], hechas[6])
    SALIDA.mkdir(parents=True, exist_ok=True)
    cuadros[0].save(SALIDA / ARCHIVO, save_all=True, append_images=cuadros[1:], duration=tiempos, loop=0, disposal=2)
    print(f"Listo: {SALIDA / ARCHIVO}")
    if "--revision" in sys.argv:
        hoja = Image.new("RGB", (2 * 540 + 20, 540), "white")
        for col, k in enumerate((0, 6)):
            hoja.paste(hechas[k].resize((540, 540), Image.LANCZOS), (col * 560, 0))
        hoja.save(SALIDA / "tijeras-revision.png")
        print(f"Revisión: {SALIDA / 'tijeras-revision.png'}")


if __name__ == "__main__":
    main()
