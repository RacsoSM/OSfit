"""Genera el GIF de "Curl femoral de pie en polea", derivado de 0795.

El dataset no trae el curl femoral de pie con polea. 0795, "standing single leg curl"
(© Gym visual), hace el mismo movimiento sin peso: de pie, de espaldas, flexiona una rodilla
hacia atrás. Este script le agrega, pose por pose (ver `docs/generargifs.md`, paso 3,
"derivar"), lo que trae 0228 ("cable standing hip extension"):

  1. el cable, del tobillo a la polea baja de enfrente, solo sobre el fondo (así pasa detrás
     de la pierna de apoyo) y desvanecido en la punta, como los cables del dataset;
  2. la tobillera negra, encima del tobillo.

Uso, desde `functions/`:

    python3 -I scripts/gifsPropios/femoral_parado_polea.py [--revision]

Deja `scripts/salida/propios/femoral-parado-polea.gif` (ignorada por git). Requiere Pillow y
numpy.
"""
import io
import json
import math
import sys
import urllib.request
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

# GEMELO: `DATASET` en `scripts/bancoEjercicios.mjs`.
BASE = "https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/7455efae41b330c265e7cd4b78dfa848e7ce5ebd/"
ORIGEN = "0795"
SALIDA = Path(__file__).resolve().parent.parent / "salida" / "propios"
ARCHIVO = "femoral-parado-polea.gif"

# Tobillo de la pierna que trabaja y hacia dónde va la espinilla (de la rodilla al tobillo).
TOBILLO = {0: ((97.5, 156.0), 90.0), 6: ((68.0, 115.5), 196.0)}
POLEA = (138.0, 150.0)   # adelante y abajo; el cable se desvanece antes de llegar
GRIS_CABLE = np.array([62, 62, 66], dtype=float)


def poses() -> dict[int, np.ndarray]:
    with urllib.request.urlopen(BASE + "data/exercises.json") as r:
        url = next(e for e in json.load(r) if e["id"] == ORIGEN)["gif_url"]
    with urllib.request.urlopen(BASE + url) as r:
        gif = Image.open(io.BytesIO(r.read()))
    res = {}
    for k in (0, 6):
        gif.seek(k)
        res[k] = np.asarray(gif.convert("RGB")).astype(float)
    return res


def cable(k: int, im: np.ndarray) -> np.ndarray:
    s = 4
    lienzo = Image.new("L", (180 * s, 180 * s), 0)
    d = ImageDraw.Draw(lienzo)
    (x0, y0), _ = TOBILLO[k]
    x1, y1 = POLEA
    pasos = 60
    for n in range(pasos):
        t0, t1 = n / pasos, (n + 1) / pasos
        alfa = 1.0 if t0 < 0.5 else max(0.0, 1 - (t0 - 0.5) / 0.4)
        d.line([((x0 + (x1 - x0) * t0) * s, (y0 + (y1 - y0) * t0) * s),
                ((x0 + (x1 - x0) * t1) * s, (y0 + (y1 - y0) * t1) * s)],
               fill=int(255 * alfa), width=int(1.4 * s))
    a = np.asarray(lienzo.resize((180, 180), Image.LANCZOS)).astype(float)[..., None] / 255
    a = a * (im.min(axis=2, keepdims=True) > 232)
    return im * (1 - a) + GRIS_CABLE * a


def tobillera(k: int, im: np.ndarray) -> np.ndarray:
    """Una banda negra de 4 px de alto a lo largo de la espinilla y 9 de ancho."""
    s = 4
    (x, y), ang = TOBILLO[k]
    u = np.array([math.cos(math.radians(ang)), math.sin(math.radians(ang))])  # a lo largo
    v = np.array([-u[1], u[0]])                                              # a lo ancho
    esquinas = [np.array([x, y]) + a * u * 2.2 + b * v * 4.6 for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    col = Image.new("RGB", (180 * s, 180 * s), (255, 255, 255))
    alfa = Image.new("L", (180 * s, 180 * s), 0)
    ImageDraw.Draw(col).polygon([tuple(p * s) for p in esquinas], fill=(24, 24, 26))
    ImageDraw.Draw(alfa).polygon([tuple(p * s) for p in esquinas], fill=255)
    # El brillo de arriba de la banda, como la de 0228.
    brillo = [np.array([x, y]) - u * 1.2 + b * v * 4.0 for b in (-1, 1)]
    ImageDraw.Draw(col).line([tuple(p * s) for p in brillo], fill=(70, 70, 74), width=s)
    col = np.asarray(col.resize((180, 180), Image.LANCZOS)).astype(float)
    a = np.asarray(alfa.resize((180, 180), Image.LANCZOS)).astype(float)[..., None] / 255
    return im * (1 - a) + col * a


def animar(a: Image.Image, b: Image.Image) -> tuple[list[Image.Image], list[int]]:
    cuadros, tiempos = [a], [1000]
    for n in range(1, 6):
        cuadros.append(Image.blend(a, b, n / 6)); tiempos.append(100)
    cuadros.append(b); tiempos.append(1000)
    for n in range(1, 6):
        cuadros.append(Image.blend(b, a, n / 6)); tiempos.append(100)
    return cuadros, tiempos


def main() -> None:
    hechas = {k: Image.fromarray(np.clip(tobillera(k, cable(k, im)), 0, 255).astype(np.uint8)) for k, im in poses().items()}
    cuadros, tiempos = animar(hechas[0], hechas[6])
    SALIDA.mkdir(parents=True, exist_ok=True)
    cuadros[0].save(SALIDA / ARCHIVO, save_all=True, append_images=cuadros[1:], duration=tiempos, loop=0, disposal=2)
    print(f"Listo: {SALIDA / ARCHIVO}")
    if "--revision" in sys.argv:
        hoja = Image.new("RGB", (2 * 540 + 20, 540), "white")
        for col, k in enumerate((0, 6)):
            hoja.paste(hechas[k].resize((540, 540), Image.LANCZOS), (col * 560, 0))
        hoja.save(SALIDA / "femoral-parado-revision.png")
        print(f"Revisión: {SALIDA / 'femoral-parado-revision.png'}")


if __name__ == "__main__":
    main()
