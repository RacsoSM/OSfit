"""Genera el GIF de "Hip thrust en máquina".

El dataset no trae el hip thrust en máquina, ni siquiera un hip thrust con la espalda en un
banco. El más parecido es 1409, "barbell glute bridge" (© Gym visual): el mismo empuje de
cadera, acostado, con una barra sobre la cadera. Este script cambia la barra por la máquina,
pose por pose (ver `docs/generargifs.md`, paso 3, "derivar"):

  1. borra la barra salvo el tramo de la cadera y el mango que agarra la mano (bajo la barra
     no hay mano ni cara que recuperar), y rellena lo que tapaba uniendo los dos bordes de la
     barra (`rellenar`);
  2. dibuja detrás de los pies la base del pivote de la máquina (una plataforma bajo la
     espalda se leía como un objeto enfrente del cuerpo, por la perspectiva);
  3. sobre la cadera, el rodillo acolchado negro, y del rodillo a un pivote junto a los pies,
     el brazo de la palanca en metal gris claro, como las máquinas de Gym visual.

Uso, desde `functions/`:

    python3 -I scripts/gifsPropios/hip_thrust_maquina.py             # baja 1409 del dataset
    python3 -I scripts/gifsPropios/hip_thrust_maquina.py --revision  # además, hoja ampliada

Deja `scripts/salida/propios/hip-thrust-maquina.gif` (ignorada por git). Requiere Pillow y
numpy.
"""
import io
import sys
import urllib.request
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

# GEMELO: `DATASET` en `scripts/bancoEjercicios.mjs`.
URL_ORIGEN = (
    "https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/"
    "7455efae41b330c265e7cd4b78dfa848e7ce5ebd/videos/1409-qKBpF7I.gif"
)
SALIDA = Path(__file__).resolve().parent.parent / "salida" / "propios"
ARCHIVO = "hip-thrust-maquina.gif"

# La barra de cada pose: y = m·x + c, visible entre `desde` y `hasta` (x), ajustada sobre sus
# píxeles; `centro`, el punto de la cadera donde va el rodillo.
BARRA = {
    0: {"m": -0.670, "c": 151.0, "desde": 8, "hasta": 92, "centro": 90.0},
    6: {"m": -0.545, "c": 103.0, "desde": 0, "hasta": 145, "centro": 82.0},
}
ANCHO_BARRA = 5.0    # px a cada lado de la recta que se borran
LARGO_RODILLO = 40   # px a lo largo de la barra
GRUESO_RODILLO = 6.0  # radio, px
MANGO = 60  # px de barra que se quedan como mango, del rodillo hacia quien mira
PIVOTE = (150.0, 150.0)  # donde gira la palanca, junto a los pies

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


def eje(k: int) -> tuple[np.ndarray, np.ndarray]:
    """El punto del rodillo y la dirección de la barra (unitaria, hacia la derecha)."""
    b = BARRA[k]
    d = np.array([1.0, b["m"]]); d /= np.linalg.norm(d)
    x = b["centro"]
    return np.array([x, b["m"] * x + b["c"]]), d


def banda(k: int, sin_rodillo: bool) -> np.ndarray:
    b = BARRA[k]
    yy, xx = np.mgrid[0:180, 0:180]
    dist = np.abs(yy - (b["m"] * xx + b["c"])) / np.sqrt(1 + b["m"] ** 2)
    # El extremo de la barra (el manguito) es más grueso que el resto.
    ancho = np.where(xx < b["desde"] + 50, ANCHO_BARRA + 2.5, ANCHO_BARRA)
    res = (dist <= ancho) & (xx >= b["desde"]) & (xx <= b["hasta"])
    if sin_rodillo:
        centro, d = eje(k)
        a_lo_largo = (xx - centro[0]) * d[0] + (yy - centro[1]) * d[1]
        # Del lado de quien mira queda el mango que agarra la mano (la mano y, de pie, la cara
        # quedan bajo la barra en el original: no hay nada que recuperar debajo).
        res &= (a_lo_largo > LARGO_RODILLO / 2 - 1) | (a_lo_largo < -(LARGO_RODILLO / 2 + MANGO))
    return res


def rellenar(k: int, im: np.ndarray, hueco: np.ndarray) -> np.ndarray:
    """Rellena `hueco` (la barra) cruzándola: cada píxel interpola entre los dos bordes de la
    barra, en perpendicular a ella.

    Así los contornos que la barra tapaba (el antebrazo, el hombro) se unen de un borde al otro,
    y donde de ambos lados hay fondo queda blanco. Copiar el pedazo de la otra pose dejaba
    rayas, porque el brazo no queda exactamente en el mismo lugar entre poses, y rellenar por
    difusión dejaba manchas grises.
    """
    b = BARRA[k]
    n = np.array([-b["m"], 1.0]); n /= np.linalg.norm(n)  # normal a la barra, hacia abajo
    res = im.copy()
    ys, xs = np.nonzero(hueco)
    linea = b["m"] * xs + b["c"]
    # Distancia (con signo) a la recta y los dos bordes, un poco por fuera del hueco.
    dist = (ys - linea) / np.sqrt(1 + b["m"] ** 2)
    borde = ANCHO_BARRA + (np.where(xs < b["desde"] + 50, 2.5, 0.0)) + 1.5
    d = np.array([1.0, b["m"]]); d /= np.linalg.norm(d)
    def muestra(signo):
        # Promediada a lo largo de la barra (±2 px) y un píxel más afuera, para no arrastrar
        # en rayas cada detalle del borde.
        suma = 0
        for a in (-2, -1, 0, 1, 2):
            for extra in (0, 1):
                px = np.clip(np.round(xs + n[0] * (signo * (borde + extra) - dist) + d[0] * a), 0, 179).astype(int)
                py = np.clip(np.round(ys + n[1] * (signo * (borde + extra) - dist) + d[1] * a), 0, 179).astype(int)
                suma = suma + im[py, px]
        return suma / 10
    arriba, abajo = muestra(-1), muestra(1)
    t = ((dist + borde) / (2 * borde))[:, None]
    valor = arriba * (1 - t) + abajo * t
    # Fondo de un lado y casi fondo del otro (la orilla gris de la barra): blanco.
    claro = lambda v: v.min(axis=1)
    fondo = ((claro(arriba) > 228) & (claro(abajo) > 200)) | ((claro(abajo) > 228) & (claro(arriba) > 200))
    valor[fondo] = 255
    res[ys, xs] = valor
    return res


def borrar_barra(pose: dict[int, np.ndarray]) -> dict[int, np.ndarray]:
    return {k: rellenar(k, im, banda(k, True)) for k, im in pose.items()}


def capa(dibujar) -> tuple[np.ndarray, np.ndarray]:
    """Dibuja a ×4 con `dibujar(d, s)` y devuelve (color, alfa) a 180×180, suavizado."""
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


def base(k: int, im: np.ndarray) -> np.ndarray:
    """La base del pivote en el piso, detrás de los pies: solo se pinta donde hay fondo."""
    x, y = PIVOTE
    def dib(dc, da, s):
        caja = [(x - 16) * s, (y + 2) * s, (x + 22) * s, (y + 7) * s]
        dc.rounded_rectangle(caja, radius=2 * s, fill=METAL[1]); da.rounded_rectangle(caja, radius=2 * s, fill=255)
        dc.rectangle([(x - 16) * s, (y + 2) * s, (x + 22) * s, (y + 3) * s], fill=METAL[0])
        torre = [(x - 3) * s, (y - 2) * s, (x + 3) * s, (y + 4) * s]
        dc.rectangle(torre, fill=METAL[2]); da.rectangle(torre, fill=255)
    col, a = capa(dib)
    fondo = (im.min(axis=2, keepdims=True) > 228).astype(float)
    a = a * fondo
    return im * (1 - a) + col * a


def maquina(k: int, im: np.ndarray) -> np.ndarray:
    """El rodillo sobre la cadera y el brazo de la palanca hasta el pivote, por encima."""
    centro, d = eje(k)
    cerca = centro - d * LARGO_RODILLO / 2  # el extremo del lado de quien mira
    def dib(dc, da, s):
        tubo(dc, da, s, tuple(cerca + np.array([0, 2])), PIVOTE, 2.6, METAL)
        x, y = PIVOTE
        dc.ellipse([(x - 4.5) * s, (y - 4.5) * s, (x + 4.5) * s, (y + 4.5) * s], fill=METAL[2])
        da.ellipse([(x - 4.5) * s, (y - 4.5) * s, (x + 4.5) * s, (y + 4.5) * s], fill=255)
        dc.ellipse([(x - 2) * s, (y - 2) * s, (x + 2) * s, (y + 2) * s], fill=COJIN[1])
        punta = centro - d * (LARGO_RODILLO / 2 + MANGO)
        dc.ellipse([(punta[0] - 2.4) * s, (punta[1] - 2.4) * s, (punta[0] + 2.4) * s, (punta[1] + 2.4) * s], fill=COJIN[1])
        da.ellipse([(punta[0] - 2.4) * s, (punta[1] - 2.4) * s, (punta[0] + 2.4) * s, (punta[1] + 2.4) * s], fill=255)
        tubo(dc, da, s, tuple(centro - d * LARGO_RODILLO / 2), tuple(centro + d * LARGO_RODILLO / 2), GRUESO_RODILLO, COJIN[::-1] if False else [COJIN[0], COJIN[1], COJIN[2]])
    col, a = capa(dib)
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
    pose = borrar_barra(poses())
    hechas = {}
    for k, im in pose.items():
        im = maquina(k, base(k, im))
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
