"""Genera el GIF de "Abducción de cadera en polea" (glúteo), derivado de 0168.

El dataset no trae la abducción de pie con polea. 0168, "cable hip adduction" (© Gym visual),
es el mismo movimiento de la pierna, de pie y de frente, pero con el cable del lado de afuera
(la pierna cierra contra él). Este script lo convierte en abducción, pose por pose (ver
`docs/generargifs.md`, paso 3, "derivar"):

  1. borra el cable, que sale hacia la izquierda sobre el fondo, y en la pose de arriba gira
     la pierna unos grados más hacia afuera, sobre la cadera, para que suba más;
  2. dibuja otro, de la tobillera hacia la polea del lado de adentro, solo sobre el fondo:
     así cruza por detrás de la pierna de apoyo y la pierna abre contra él;
  3. quita el rojo del aductor (lo deja en gris, como la piel) y marca en rojo el glúteo medio,
     el costado de la cadera de la pierna que trabaja.

Uso, desde `functions/`:

    python3 -I scripts/gifsPropios/abductor_polea.py [--revision]

Deja `scripts/salida/propios/abductor-polea.gif` (ignorada por git). Requiere Pillow y numpy.
"""
import io
import json
import sys
import urllib.request
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

# GEMELO: `DATASET` en `scripts/bancoEjercicios.mjs`.
BASE = "https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/7455efae41b330c265e7cd4b78dfa848e7ce5ebd/"
ORIGEN = "0168"
SALIDA = Path(__file__).resolve().parent.parent / "salida" / "propios"
ARCHIVO = "abductor-polea.gif"

TOBILLERA = {0: (87.0, 142.0), 6: (105.0, 151.0)}  # de donde sale el cable
# Donde va el cable viejo solo hay fondo: x0, x1, y0, y1 de la zona que se pone en blanco.
CABLE_VIEJO = {0: [(0, 79, 118, 146, 256), (79, 84, 134, 142, 245)],
               6: [(0, 90, 115, 155, 256), (90, 98, 142, 150, 245), (98, 101, 145, 149, 245), (101, 104, 145, 149, 110)]}
POLEA = (176.0, 160.0)
# Pose de arriba: la pierna sube más (entrenador, 2026-12-02: "que suba un poco más"). Se gira
# como pieza rígida sobre la cadera; la separa de la de apoyo la línea x = SEPARA + (y − 95)·INCLINA.
CADERA = (90.0, 90.0)
GIRO_EXTRA = 11.0  # grados, hacia afuera
SEPARA = 99.5
INCLINA = 0.1
DESDE_Y = 96       # arriba de esto la cadera se queda como está
GLUTEO_MEDIO = {0: ((92.5, 86.0), (6.0, 10.0)), 6: ((94.0, 86.0), (5.5, 10.0))}  # centro, semiejes
GRIS_CABLE = np.array([62, 62, 66], dtype=float)
ROJO = np.array([214, 92, 80], dtype=float)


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


def borrar_cable(k: int, im: np.ndarray) -> np.ndarray:
    res = im.copy()
    # (x0, x1, y0, y1, umbral): se borra lo más oscuro que el umbral. Junto a la pierna el
    # umbral baja, para llevarse el cable y no la orilla de la espinilla.
    for x0, x1, y0, y1, umbral in CABLE_VIEJO[k]:
        zona = res[y0:y1 + 1, x0:x1 + 1]
        zona[zona.mean(axis=2) < umbral] = 255
    return res


def girar(p: tuple[float, float], grados: float) -> tuple[float, float]:
    """Gira un punto sobre la cadera; positivo = hacia afuera (en pantalla, horario)."""
    a = np.radians(grados)
    dx, dy = p[0] - CADERA[0], p[1] - CADERA[1]
    return CADERA[0] + dx * np.cos(a) - dy * np.sin(a), CADERA[1] + dx * np.sin(a) + dy * np.cos(a)


def subir_pierna(im: np.ndarray) -> np.ndarray:
    """La pierna que trabaja (pose de arriba), girada `GIRO_EXTRA` más hacia afuera."""
    yy, xx = np.mgrid[0:180, 0:180]
    pierna = (xx < SEPARA + (yy - 95) * INCLINA) & (yy >= 84) & (im.min(axis=2) < 250)
    capa = Image.fromarray(np.dstack([im, pierna * 255.0]).astype(np.uint8), "RGBA")
    girada = np.asarray(capa.rotate(-GIRO_EXTRA, resample=Image.BICUBIC, center=CADERA)).astype(float)
    res = im.copy()
    res[pierna & (yy >= DESDE_Y)] = 255
    a = girada[..., 3:] / 255
    return res * (1 - a) + girada[..., :3] * a


def cable(k: int, im: np.ndarray) -> np.ndarray:
    s = 4
    lienzo = Image.new("L", (180 * s, 180 * s), 0)
    d = ImageDraw.Draw(lienzo)
    (x0, y0), (x1, y1) = (girar(TOBILLERA[0], GIRO_EXTRA) if k == 0 else TOBILLERA[k]), POLEA
    pasos = 60
    for n in range(pasos):
        t0, t1 = n / pasos, (n + 1) / pasos
        alfa = 1.0 if t0 < 0.5 else max(0.0, 1 - (t0 - 0.5) / 0.45)
        d.line([((x0 + (x1 - x0) * t0) * s, (y0 + (y1 - y0) * t0) * s),
                ((x0 + (x1 - x0) * t1) * s, (y0 + (y1 - y0) * t1) * s)],
               fill=int(255 * alfa), width=int(1.4 * s))
    a = np.asarray(lienzo.resize((180, 180), Image.LANCZOS)).astype(float)[..., None] / 255
    a = a * (im.min(axis=2, keepdims=True) > 232)
    return im * (1 - a) + GRIS_CABLE * a


def musculos(k: int, im: np.ndarray) -> np.ndarray:
    res = im.copy()
    r, g, b = im[..., 0], im[..., 1], im[..., 2]
    luz = 0.3 * r + 0.59 * g + 0.11 * b
    rojo = (r - g > 25) & (r - b > 25)
    gris = np.clip(luz * 1.12, 0, 255)
    res[rojo] = np.stack([gris, gris, gris], axis=-1)[rojo]
    # Glúteo medio: la piel de esa zona, teñida de rojo conservando su sombreado.
    (cx, cy), (rx, ry) = GLUTEO_MEDIO[k]
    yy, xx = np.mgrid[0:180, 0:180]
    zona = ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2 <= 1
    piel = zona & (luz < 245)
    tono = (luz[..., None] / 255) ** 0.8 * ROJO
    res[piel] = (0.1 * res + 0.9 * tono)[piel]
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
    hechas = {}
    for k, im in poses().items():
        im = borrar_cable(k, im)
        if k == 0:
            im = subir_pierna(im)
        im = musculos(k, cable(k, im))
        hechas[k] = Image.fromarray(np.clip(im, 0, 255).astype(np.uint8))
    cuadros, tiempos = animar(hechas[0], hechas[6])
    SALIDA.mkdir(parents=True, exist_ok=True)
    cuadros[0].save(SALIDA / ARCHIVO, save_all=True, append_images=cuadros[1:], duration=tiempos, loop=0, disposal=2)
    print(f"Listo: {SALIDA / ARCHIVO}")
    if "--revision" in sys.argv:
        hoja = Image.new("RGB", (2 * 540 + 20, 540), "white")
        for col, k in enumerate((0, 6)):
            hoja.paste(hechas[k].resize((540, 540), Image.LANCZOS), (col * 560, 0))
        hoja.save(SALIDA / "abductor-revision.png")
        print(f"Revisión: {SALIDA / 'abductor-revision.png'}")


if __name__ == "__main__":
    main()
