"""Junta los cuadros en hojas de revision y en la animacion final.

Uso: python armar.py hoja <salida.png> <png> [<png> ...]
     python armar.py animar <carpeta_cuadros> <nombre> <carpeta_salida>
"""
import glob
import os
import sys

from PIL import Image


def sobre_blanco(ruta, lado):
    im = Image.open(ruta).convert("RGBA")
    f = Image.new("RGBA", im.size, (255, 255, 255, 255))
    f.alpha_composite(im)
    return f.convert("RGB").resize((lado, lado), Image.LANCZOS)


def hoja(salida, rutas, lado=540):
    h = Image.new("RGB", (lado * 2, lado * ((len(rutas) + 1) // 2)), "white")
    for i, r in enumerate(rutas):
        h.paste(sobre_blanco(r, lado), ((i % 2) * lado, (i // 2) * lado))
    h.save(salida)


def animar(cuadros, nombre, salida, lado=360):
    rutas = sorted(glob.glob(os.path.join(cuadros, nombre + "_*.png")))
    fr = [sobre_blanco(r, lado) for r in rutas]
    n = len(fr)
    orden = list(range(n)) + list(range(n - 2, 0, -1))
    dur = [800 if i == 0 else 600 if i == n - 1 else 70 for i in orden]
    seq = [fr[i] for i in orden]
    seq[0].save(os.path.join(salida, nombre + ".webp"), save_all=True, append_images=seq[1:],
                duration=dur, loop=0, quality=88, method=6)
    # paleta comun para que el GIF no parpadee
    base = Image.new("RGB", (lado * 2, lado))
    base.paste(fr[0], (0, 0))
    base.paste(fr[-1], (lado, 0))
    pal = base.quantize(colors=255, method=Image.MEDIANCUT)
    g = [f.quantize(palette=pal, dither=Image.Dither.NONE) for f in seq]
    g[0].save(os.path.join(salida, nombre + ".gif"), save_all=True, append_images=g[1:], duration=dur, loop=0)


if __name__ == "__main__":
    if sys.argv[1] == "hoja":
        hoja(sys.argv[2], sys.argv[3:])
    else:
        animar(sys.argv[2], sys.argv[3], sys.argv[4])
