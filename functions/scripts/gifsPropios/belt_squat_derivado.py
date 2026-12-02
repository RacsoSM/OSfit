"""Genera el GIF de "Belt squat" en máquina, derivado de 0852 (estilo Gym visual).

Alternativa a `belt_squat.py` (estilo pictograma). Entrenador, 2026-12-02: "ya hay una belt
squat pero la reemplazaremos por esta" (foto de una máquina de palanca) y luego "intenta los
que se puedan crearlos con el estilo de animación anterior". 0852, "weighted squat"
(© Gym visual), es una sentadilla con un disco colgando del cinturón, parado en dos bancos.
Este script la convierte en la máquina, pose por pose (ver `docs/generargifs.md`, paso 3):

  1. borra el disco y las patas de los bancos: las tablas negras quedan como la plataforma
     (con la ranura al centro, como la de la máquina);
  2. dibuja la palanca, del pivote al frente de la plataforma hasta entre las piernas, y la
     cadena del cinturón a la palanca. Se pinta solo sobre el fondo y la plataforma, así
     queda detrás de las piernas.

Uso, desde `functions/`:

    python3 -I scripts/gifsPropios/belt_squat_derivado.py [--revision]

Deja `scripts/salida/propios/belt-squat-derivado.gif` (ignorada por git). Requiere Pillow y
numpy.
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
ORIGEN = "0852"
SALIDA = Path(__file__).resolve().parent.parent / "salida" / "propios"
ARCHIVO = "belt-squat-derivado.gif"

DISCO = {0: ((91.5, 104.5), (12.0, 15.0), (81, 101)), 6: ((90.0, 146.0), (13.0, 13.0), (0, 179))}
TABLAS_HASTA = 139           # abajo de esto (y) solo hay patas y piso
PIVOTE = (141.0, 125.0)
PUNTA = {0: (92.0, 117.0), 6: (91.0, 125.0)}    # el extremo de la palanca, entre las piernas
CINTURON = {0: (90.0, 92.0), 6: (89.0, 100.0)}  # de donde baja la cadena
BAJAR = 14  # px
METAL = [(236, 236, 238), (205, 206, 210), (150, 151, 156)]  # luz, cuerpo, sombra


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


def limpiar(k: int, im: np.ndarray) -> np.ndarray:
    res = im.copy()
    yy, xx = np.mgrid[0:180, 0:180]
    gris = im.mean(axis=2)
    # El disco se ve elíptico (de 3/4): centro, semiejes y franja de x que se borra entera
    # (entre los muslos; a los lados están las piernas).
    (cx, cy), (rx, ry), (x0, x1) = DISCO[k]
    disco = ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2 <= 1
    res[disco & (xx >= x0) & (xx <= x1)] = 255
    res[yy > TABLAS_HASTA] = 255
    res[(yy > TABLAS_HASTA - 5) & (gris > 150)] = 255  # patas claras pegadas a las tablas
    return res


def capa(dibujar) -> tuple[np.ndarray, np.ndarray]:
    s = 4
    col = Image.new("RGB", (180 * s, 180 * s), (255, 255, 255))
    alfa = Image.new("L", (180 * s, 180 * s), 0)
    dibujar(ImageDraw.Draw(col), ImageDraw.Draw(alfa), s)
    col = np.asarray(col.resize((180, 180), Image.LANCZOS)).astype(float)
    a = np.asarray(alfa.resize((180, 180), Image.LANCZOS)).astype(float)[..., None] / 255
    return col, a


def tubo(dc, da, s, p0, p1, radio, colores):
    for r, color in ((radio, colores[2]), (radio * 0.78, colores[1]), (radio * 0.32, colores[0])):
        dc.line([tuple(np.array(p0) * s), tuple(np.array(p1) * s)], fill=color, width=max(1, int(2 * r * s)))
        if color is colores[2]:
            da.line([tuple(np.array(p0) * s), tuple(np.array(p1) * s)], fill=255, width=max(1, int(2 * r * s)))
        for q in (p0, p1):
            x, y = np.array(q) * s
            dc.ellipse([x - r * s, y - r * s, x + r * s, y + r * s], fill=color)
            if color is colores[2]:
                da.ellipse([x - r * s, y - r * s, x + r * s, y + r * s], fill=255)


def maquina(k: int, im: np.ndarray) -> np.ndarray:
    def dib(dc, da, s):
        tubo(dc, da, s, PIVOTE, PUNTA[k], 2.6, METAL)
        x, y = PIVOTE
        dc.rounded_rectangle([(x - 5) * s, (y - 3) * s, (x + 5) * s, (y + 6) * s], radius=s, fill=METAL[2])
        da.rounded_rectangle([(x - 5) * s, (y - 3) * s, (x + 5) * s, (y + 6) * s], radius=s, fill=255)
        dc.ellipse([(x - 2) * s, (y - 2) * s, (x + 2) * s, (y + 2) * s], fill=(40, 40, 44))
        # La cadena, del cinturón a la punta de la palanca.
        dc.line([tuple(np.array(CINTURON[k]) * s), tuple(np.array(PUNTA[k]) * s)], fill=(60, 60, 64), width=int(1.2 * s))
        da.line([tuple(np.array(CINTURON[k]) * s), tuple(np.array(PUNTA[k]) * s)], fill=255, width=int(1.2 * s))
    col, a = capa(dib)
    gris = im.mean(axis=2, keepdims=True)
    yy = np.mgrid[0:180, 0:180][0][..., None]
    detras_ok = (im.min(axis=2, keepdims=True) > 228) | ((yy >= 124) & (gris < 90))
    a = a * detras_ok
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
        im = maquina(k, limpiar(k, im))
        # Sin las patas de los bancos sobra abajo: se baja todo para centrarlo.
        im = np.concatenate([np.full((BAJAR, 180, 3), 255.0), im[:-BAJAR]])
        hechas[k] = Image.fromarray(np.clip(im, 0, 255).astype(np.uint8))
    cuadros, tiempos = animar(hechas[0], hechas[6])
    SALIDA.mkdir(parents=True, exist_ok=True)
    cuadros[0].save(SALIDA / ARCHIVO, save_all=True, append_images=cuadros[1:], duration=tiempos, loop=0, disposal=2)
    print(f"Listo: {SALIDA / ARCHIVO}")
    if "--revision" in sys.argv:
        hoja = Image.new("RGB", (2 * 540 + 20, 540), "white")
        for col, k in enumerate((0, 6)):
            hoja.paste(hechas[k].resize((540, 540), Image.LANCZOS), (col * 560, 0))
        hoja.save(SALIDA / "belt-squat-derivado-revision.png")
        print(f"Revisión: {SALIDA / 'belt-squat-derivado-revision.png'}")


if __name__ == "__main__":
    main()
