"""Genera el GIF de "Curl bayesiano en polea" (curl a una mano con la polea detrás).

El dataset no trae el curl bayesiano. El más parecido es 0190, "cable one arm curl" (© Gym
visual): mismo curl a una mano en polea baja y de pie, pero con la polea ENFRENTE. Este script
le cambia el cable, pose por pose (ver `docs/generargifs.md`, paso 3, "derivar"):

  1. borra el cable que va hacia el frente; donde pasaba por encima del cuerpo, copia ese
     pedazo de la otra pose (las piernas y el torso no se mueven entre poses);
  2. dibuja el cable nuevo saliendo hacia atrás y abajo, solo sobre el fondo, para que quede
     detrás del cuerpo, con la misma punta desvanecida del original.

El brazo no se mueve hacia atrás (en el bayesiano el codo queda un poco por detrás del
torso): moverlo a 180 px se veía peor que dejarlo. Lo que dice "bayesiano" es el cable.

Uso, desde `functions/`:

    python3 -I scripts/gifsPropios/curl_bayesian.py             # baja 0190 del dataset
    python3 -I scripts/gifsPropios/curl_bayesian.py --revision  # además, hoja ampliada

Deja `scripts/salida/propios/curl-bayesiano-polea.gif` (ignorada por git). Requiere Pillow y
numpy.
"""
import io
import sys
import urllib.request
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

# GEMELO: `DATASET` en `scripts/bancoEjercicios.mjs`.
URL_ORIGEN = (
    "https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/"
    "7455efae41b330c265e7cd4b78dfa848e7ce5ebd/videos/0190-YTur5nR.gif"
)
SALIDA = Path(__file__).resolve().parent.parent / "salida" / "propios"
ARCHIVO = "curl-bayesiano-polea.gif"

# El cable de cada pose en el original: y = m·x + c, desde la empuñadura (`hasta_x`) hacia la
# izquierda (ajustadas sobre los píxeles del cable).
CABLE_VIEJO = {0: (-0.660, 175.0, 113), 6: (-1.38, 196.0, 101)}
# Dónde sale el cable nuevo (la parte baja de la empuñadura) y hacia dónde va (atrás, abajo).
SALE = {0: (119.0, 101.0), 6: (110.0, 55.0)}
POLEA = (196.0, 168.0)
ANCHO_BANDA = 2.1  # px a cada lado de la recta que se borran
GRIS = np.array([62, 62, 66], dtype=float)


def poses() -> dict[int, np.ndarray]:
    with urllib.request.urlopen(URL_ORIGEN) as r:
        gif = Image.open(io.BytesIO(r.read()))
    res = {}
    for k in (0, 6):
        gif.seek(k)
        res[k] = np.asarray(gif.convert("RGB")).astype(float)
    return res


def banda(k: int) -> np.ndarray:
    """Los píxeles del cable viejo de la pose `k`."""
    m, c, hasta = CABLE_VIEJO[k]
    yy, xx = np.mgrid[0:180, 0:180]
    d = np.abs(yy - (m * xx + c)) / np.sqrt(1 + m * m)
    return (d <= ANCHO_BANDA) & (xx <= hasta)


def borrar_cable(pose: dict[int, np.ndarray]) -> dict[int, np.ndarray]:
    bandas = {k: banda(k) for k in pose}
    res = {}
    for k, im in pose.items():
        otra = 6 if k == 0 else 0
        nueva = im.copy()
        b = bandas[k]
        copiable = b & ~bandas[otra]
        nueva[copiable] = pose[otra][copiable]
        nueva[b & bandas[otra]] = 255
        res[k] = nueva
    return res


def dibujar_cable(im: np.ndarray, desde: tuple[float, float]) -> np.ndarray:
    """El cable nuevo, de la empuñadura a la polea de atrás, solo donde se ve el fondo."""
    escala = 4
    lienzo = Image.new("L", (180 * escala, 180 * escala), 0)
    d = ImageDraw.Draw(lienzo)
    (x0, y0), (x1, y1) = desde, POLEA
    pasos = 60
    for n in range(pasos):
        t0, t1 = n / pasos, (n + 1) / pasos
        # Opaco cerca de la mano; en el último 45 % se desvanece, como el original.
        alfa = 1.0 if t0 < 0.55 else max(0.0, 1 - (t0 - 0.55) / 0.45)
        d.line(
            [((x0 + (x1 - x0) * t0) * escala, (y0 + (y1 - y0) * t0) * escala),
             ((x0 + (x1 - x0) * t1) * escala, (y0 + (y1 - y0) * t1) * escala)],
            fill=int(255 * alfa), width=int(1.5 * escala),
        )
    a = np.asarray(lienzo.resize((180, 180), Image.LANCZOS)).astype(float)[..., None] / 255
    fondo = (im.min(axis=2, keepdims=True) > 232).astype(float)
    a = a * fondo
    return im * (1 - a) + GRIS * a


def animar(a: Image.Image, b: Image.Image) -> tuple[list[Image.Image], list[int]]:
    cuadros, tiempos = [a], [1000]
    for n in range(1, 6):
        cuadros.append(Image.blend(a, b, n / 6)); tiempos.append(100)
    cuadros.append(b); tiempos.append(1000)
    for n in range(1, 6):
        cuadros.append(Image.blend(b, a, n / 6)); tiempos.append(100)
    return cuadros, tiempos


def main() -> None:
    pose = borrar_cable(poses())
    hechas = {k: Image.fromarray(np.clip(dibujar_cable(im, SALE[k]), 0, 255).astype(np.uint8)) for k, im in pose.items()}
    cuadros, tiempos = animar(hechas[0], hechas[6])
    SALIDA.mkdir(parents=True, exist_ok=True)
    cuadros[0].save(SALIDA / ARCHIVO, save_all=True, append_images=cuadros[1:], duration=tiempos, loop=0, disposal=2)
    print(f"Listo: {SALIDA / ARCHIVO}")
    if "--revision" in sys.argv:
        hoja = Image.new("RGB", (2 * 540 + 20, 540), "white")
        for col, k in enumerate((0, 6)):
            hoja.paste(hechas[k].resize((540, 540), Image.LANCZOS), (col * 560, 0))
        hoja.save(SALIDA / "curl-bayesiano-revision.png")
        print(f"Revisión: {SALIDA / 'curl-bayesiano-revision.png'}")


if __name__ == "__main__":
    main()
