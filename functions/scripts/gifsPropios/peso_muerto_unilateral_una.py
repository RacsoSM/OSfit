"""Genera el GIF de "Peso muerto unilateral con mancuerna" (una sola), derivado de 1757.

1757, "dumbbell single leg deadlift" (© Gym visual), es el ejercicio con una mancuerna en cada
mano; el entrenador lo quiere con una sola (2026-12-02). De perfil, en la pose de arriba la
mancuerna de atrás queda tapada por la de adelante, así que solo hay que quitarla en la de
abajo (ver `docs/generargifs.md`, paso 3, "derivar"): se borra lo oscuro de la mancuerna de
atrás (fuera del círculo del disco de adelante) y la mano de atrás queda vacía.

Uso, desde `functions/`:

    python3 -I scripts/gifsPropios/peso_muerto_unilateral_una.py [--revision]

Deja `scripts/salida/propios/peso-muerto-unilateral-mancuerna.gif` (ignorada por git). Requiere
Pillow y numpy.
"""
import io
import json
import sys
import urllib.request
from pathlib import Path

import numpy as np
from PIL import Image

# GEMELO: `DATASET` en `scripts/bancoEjercicios.mjs`.
BASE = "https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/7455efae41b330c265e7cd4b78dfa848e7ce5ebd/"
ORIGEN = "1757"
SALIDA = Path(__file__).resolve().parent.parent / "salida" / "propios"
ARCHIVO = "peso-muerto-unilateral-mancuerna.gif"

ATRAS = (121, 141, 131, 154)          # x0, x1, y0, y1: la mancuerna de atrás, pose de abajo
DISCO_ADELANTE = ((150.0, 146.0), 10.5)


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


def quitar_atras(im: np.ndarray) -> np.ndarray:
    res = im.copy()
    yy, xx = np.mgrid[0:180, 0:180]
    x0, x1, y0, y1 = ATRAS
    (cx, cy), r = DISCO_ADELANTE
    zona = (xx >= x0) & (xx <= x1) & (yy >= y0) & (yy <= y1) & ((xx - cx) ** 2 + (yy - cy) ** 2 > r * r)
    # Lo oscuro de la mancuerna, y abajo de la mano también sus orillas grises claras.
    oscuro = im.mean(axis=2) < 95
    orilla = (im.mean(axis=2) < 240) & (yy >= y0 + 2) & (xx >= x0 + 1)
    res[zona & (oscuro | orilla)] = 255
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
    p = poses()
    hechas = {0: Image.fromarray(p[0].astype(np.uint8)),
              6: Image.fromarray(np.clip(quitar_atras(p[6]), 0, 255).astype(np.uint8))}
    cuadros, tiempos = animar(hechas[0], hechas[6])
    SALIDA.mkdir(parents=True, exist_ok=True)
    cuadros[0].save(SALIDA / ARCHIVO, save_all=True, append_images=cuadros[1:], duration=tiempos, loop=0, disposal=2)
    print(f"Listo: {SALIDA / ARCHIVO}")
    if "--revision" in sys.argv:
        hoja = Image.new("RGB", (2 * 540 + 20, 540), "white")
        for col, k in enumerate((0, 6)):
            hoja.paste(hechas[k].resize((540, 540), Image.LANCZOS), (col * 560, 0))
        hoja.save(SALIDA / "peso-muerto-una-revision.png")


if __name__ == "__main__":
    main()
