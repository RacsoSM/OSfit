"""Genera el GIF de "Hip thrust en máquina".

El dataset no trae el hip thrust en máquina. El más parecido es 0058, "barbell lying lifting
(on hip)" (© Gym visual): hip thrust con barra, la espalda apoyada en un banco y los pies en el
piso. Este script lo convierte en una máquina de hip thrust de discos, pose por pose (ver
`docs/generargifs.md`, paso 3, "derivar"):

  1. detrás del cuerpo (solo sobre el fondo), las palancas en metal gris claro, de cada disco a
     un pivote en el piso, el riel que las une y la plataforma inclinada de los pies;
  2. sobre la cadera, entre las manos, el rodillo acolchado negro.

El banco queda como el respaldo de la máquina, y los discos y los extremos de la barra como los
cuernos donde se cargan. Antes se derivaba de 1409 (puente de glúteo en el piso), pero el
entrenador quería la máquina con respaldo y plataforma para los pies (2026-12-02).

Uso, desde `functions/`:

    python3 -I scripts/gifsPropios/hip_thrust_maquina.py             # baja 0058 del dataset
    python3 -I scripts/gifsPropios/hip_thrust_maquina.py --revision  # además, hoja ampliada

Deja `scripts/salida/propios/hip-thrust-maquina.gif` (ignorada por git). Requiere Pillow y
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
    "7455efae41b330c265e7cd4b78dfa848e7ce5ebd/videos/0058-SNFfUff.gif"
)
SALIDA = Path(__file__).resolve().parent.parent / "salida" / "propios"
ARCHIVO = "hip-thrust-maquina.gif"

# La barra de cada pose: y = m·x + c (ajustada a ojo sobre una cuadrícula).
BARRA = {0: (0.387, 54.0), 6: (0.348, 39.8)}
RODILLO = (62.0, 96.0)  # x de sus extremos, sobre la cadera y entre las manos
GRUESO_RODILLO = 6.0    # radio, px
DISCOS = {0: [(23, 65), (113, 100)], 6: [(30, 52), (125, 80)]}  # centro de cada disco
PIVOTES = [(9, 116), (122, 124)]  # en el piso, uno por palanca
PLATAFORMA = [(10, 132), (36, 121), (70, 139), (44, 151)]  # bajo los pies
POSTE = [(40, 140), (44, 160), (30, 160)]  # de la plataforma al riel

METAL = [(236, 236, 238), (205, 206, 210), (150, 151, 156)]  # luz, cuerpo, sombra
COJIN = [(70, 70, 74), (34, 34, 37), (14, 14, 16)]


def poses() -> dict[int, np.ndarray]:
    with urllib.request.urlopen(URL_ORIGEN) as r:
        gif = Image.open(io.BytesIO(r.read()))
    res = {}
    for k in (0, 6):
        gif.seek(k)
        res[k] = np.asarray(gif.convert("RGB")).astype(float)
    return res


def capa(dibujar) -> tuple[np.ndarray, np.ndarray]:
    """Dibuja a ×4 con `dibujar(dc, da, s)` y devuelve (color, alfa) a 180×180, suavizado."""
    s = 4
    col = Image.new("RGB", (180 * s, 180 * s), (255, 255, 255))
    alfa = Image.new("L", (180 * s, 180 * s), 0)
    dibujar(ImageDraw.Draw(col), ImageDraw.Draw(alfa), s)
    col = np.asarray(col.resize((180, 180), Image.LANCZOS)).astype(float)
    a = np.asarray(alfa.resize((180, 180), Image.LANCZOS)).astype(float)[..., None] / 255
    return col, a


def tubo(dc, da, s, p0, p1, radio, colores):
    """Un tubo con su sombra, su cuerpo y su brillo (como el metal de Gym visual)."""
    for r, color in ((radio, colores[2]), (radio * 0.78, colores[1]), (radio * 0.32, colores[0])):
        dc.line([tuple(np.array(p0) * s), tuple(np.array(p1) * s)], fill=color, width=max(1, int(2 * r * s)))
        if color is colores[2]:
            da.line([tuple(np.array(p0) * s), tuple(np.array(p1) * s)], fill=255, width=max(1, int(2 * r * s)))
        for q in (p0, p1):
            x, y = np.array(q) * s
            dc.ellipse([x - r * s, y - r * s, x + r * s, y + r * s], fill=color)
            if color is colores[2]:
                da.ellipse([x - r * s, y - r * s, x + r * s, y + r * s], fill=255)


def poligono(dc, da, s, puntos, color):
    dc.polygon([(x * s, y * s) for x, y in puntos], fill=color)
    da.polygon([(x * s, y * s) for x, y in puntos], fill=255)


def detras(k: int, im: np.ndarray) -> np.ndarray:
    """Palancas, riel y plataforma: solo se pintan donde hay fondo, así quedan detrás."""
    def dib(dc, da, s):
        for disco, pivote in zip(DISCOS[k], PIVOTES):
            tubo(dc, da, s, disco, pivote, 2.4, METAL)
        tubo(dc, da, s, PIVOTES[0], PIVOTES[1], 2.0, METAL)
        tubo(dc, da, s, POSTE[0], POSTE[1], 2.2, METAL)
        tubo(dc, da, s, POSTE[1], POSTE[2], 2.0, METAL)
        tubo(dc, da, s, PIVOTES[0], POSTE[2], 2.0, METAL)
        for x, y in PIVOTES:
            dc.ellipse([(x - 4) * s, (y - 4) * s, (x + 4) * s, (y + 4) * s], fill=METAL[2])
            da.ellipse([(x - 4) * s, (y - 4) * s, (x + 4) * s, (y + 4) * s], fill=255)
        poligono(dc, da, s, [(x, y + 3) for x, y in PLATAFORMA], METAL[2])  # su canto
        poligono(dc, da, s, PLATAFORMA, COJIN[0])
    col, a = capa(dib)
    a = a * (im.min(axis=2, keepdims=True) > 228)
    return im * (1 - a) + col * a


def rodillo(k: int, im: np.ndarray) -> np.ndarray:
    """El rodillo acolchado sobre la barra, en la cadera: por encima de todo."""
    m, c = BARRA[k]
    x0, x1 = RODILLO
    col, a = capa(lambda dc, da, s: tubo(dc, da, s, (x0, m * x0 + c), (x1, m * x1 + c), GRUESO_RODILLO, COJIN))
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
    hechas = {}
    for k, im in poses().items():
        im = rodillo(k, detras(k, im))
        hechas[k] = Image.fromarray(np.clip(im, 0, 255).astype(np.uint8))
    cuadros, tiempos = animar(hechas[0], hechas[6])
    SALIDA.mkdir(parents=True, exist_ok=True)
    cuadros[0].save(SALIDA / ARCHIVO, save_all=True, append_images=cuadros[1:], duration=tiempos, loop=0, disposal=2)
    print(f"Listo: {SALIDA / ARCHIVO}")
    if "--revision" in sys.argv:
        hoja = Image.new("RGB", (2 * 540 + 20, 540), "white")
        for col, k in enumerate((0, 6)):
            hoja.paste(hechas[k].resize((540, 540), Image.LANCZOS), (col * 560, 0))
        hoja.save(SALIDA / "hip-thrust-revision.png")
        print(f"Revisión: {SALIDA / 'hip-thrust-revision.png'}")


if __name__ == "__main__":
    main()
