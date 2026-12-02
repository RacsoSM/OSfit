"""Genera el GIF de "Curl en polea alta a una mano", en estilo pictograma (ver `pictograma.py`).

Entrenador, 2026-12-02: "un curl concentrado pero en polea alta, o sea un personaje que a la
altura de la cara más o menos tenga el brazo estirado y haga un curl con la polea sin mover el
brazo, solo flexionándolo". El dataset solo lo trae a dos manos (1636, "cable overhead curl").

De frente: el brazo izquierdo (del que mira) estirado hacia la polea a la altura del hombro,
el codo quieto, y el antebrazo gira hasta la cabeza; la otra mano en la cintura.

Uso, desde `functions/`:

    python3 -I scripts/gifsPropios/curl_polea_alta.py [--revision]

Deja `scripts/salida/propios/curl-polea-alta-unilateral.gif` (ignorada por git). Requiere Pillow.
"""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import pictograma as pg  # noqa: E402

SALIDA = Path(__file__).resolve().parent.parent / "salida" / "propios"
ARCHIVO = "curl-polea-alta-unilateral.gif"

PISO = 160.0
X = 116.0           # el centro del cuerpo
HOMBRO_I = (X - 14, 62.0)
CODO_I = (X - 38, 60.0)   # quieto
ANTEBRAZO = 22.0
GIRO = (182.0, 300.0)     # el antebrazo: estirado hacia la polea → junto a la cabeza
POLEA = (16.0, 56.0)
TORRE = (8.0, 24.0)


def cuadro(t: float):
    c = pg.Lienzo()
    a = math.radians(GIRO[0] + (GIRO[1] - GIRO[0]) * t)
    mano = (CODO_I[0] + ANTEBRAZO * math.cos(a), CODO_I[1] + ANTEBRAZO * math.sin(a))

    # La torre de la polea, a la izquierda; las pesas suben con el curl.
    x0, x1 = TORRE
    c.tubo([(x0, PISO), (x0, 20)], 2.2, pg.METAL, pg.METAL_OSCURO, 0.6)
    c.tubo([(x1, PISO), (x1, 20)], 2.2, pg.METAL, pg.METAL_OSCURO, 0.6)
    c.tubo([(x0 - 3, 18), (x1 + 3, 18)], 3.0, pg.METAL, pg.METAL_OSCURO, 0.6)
    c.tubo([(x0 - 5, PISO), (x1 + 14, PISO)], 2.4, pg.METAL, pg.METAL_OSCURO, 0.6)
    sube = 12 * t
    for n in range(8):
        y = PISO - 6 - n * 4.2 - (sube if n >= 5 else 0)
        c.caja(((x0 + x1) / 2, y), x1 - x0 - 6, 3.4, 0, pg.PESAS, pg.CONTORNO)
    c.tubo([((x0 + x1) / 2, 22), ((x0 + x1) / 2, PISO - 6 - 7 * 4.2 - sube)], 0.6, pg.CONTORNO)
    c.circulo(POLEA, 3.6, pg.METAL_OSCURO, pg.CONTORNO, 0.6)
    c.tubo([POLEA, mano], 0.7, pg.CONTORNO)  # el cable

    # Piernas.
    for lado in (-1, 1):
        cad = (X + lado * 7, 100.0)
        rod = (X + lado * 8, 128.0)
        tob = (X + lado * 9, 154.0)
        c.tubo([cad, rod], 6.0, pg.PIEL, pg.CONTORNO)
        c.tubo([rod, tob], 4.6, pg.PIEL, pg.CONTORNO)
        c.tubo([tob, (tob[0] + lado * 5, tob[1] + 3)], 3.0, pg.PIEL, pg.CONTORNO)
    # Torso: hombros anchos, cintura más angosta.
    torso = [(X - 16, 58), (X + 16, 58), (X + 11, 100), (X - 11, 100)]
    c.tubo([(X - 13, 63), (X + 13, 63)], 6.5, pg.PIEL, pg.CONTORNO)
    c.poligono([(X - 18.5, 62), (X + 18.5, 62), (X + 13.5, 101), (X - 13.5, 101)], pg.CONTORNO)
    c.poligono([(X - 17, 63), (X + 17, 63), (X + 12, 100), (X - 12, 100)], pg.PIEL)
    c.tubo([(X - 13, 63), (X + 13, 63)], 5.2, pg.PIEL)
    del torso
    c.tubo([(X, 56), (X, 46)], 4.0, pg.PIEL, pg.CONTORNO)
    c.circulo((X, 40), 9.0, pg.PIEL, pg.CONTORNO)
    # Brazo derecho (del que mira): la mano en la cintura.
    hd = (X + 16, 62.0)
    codo_d = (X + 30, 80.0)
    c.tubo([hd, codo_d], 3.8, pg.PIEL, pg.CONTORNO)
    c.tubo([codo_d, (X + 13, 94.0)], 3.2, pg.PIEL, pg.CONTORNO)
    # Brazo izquierdo: el bíceps en rojo, el codo quieto, el antebrazo gira.
    c.tubo([HOMBRO_I, CODO_I], 4.2, pg.MUSCULO, pg.CONTORNO)
    c.tubo([CODO_I, mano], 3.3, pg.PIEL, pg.CONTORNO)
    c.circulo(mano, 3.6, pg.PIEL, pg.CONTORNO)
    c.circulo(mano, 1.4, pg.COJIN)  # el agarre
    return c.cuadro()


def main() -> None:
    cuadros, tiempos = pg.animar(cuadro, quieto_abajo=600, quieto_arriba=600, paso_ms=70)
    SALIDA.mkdir(parents=True, exist_ok=True)
    pg.guardar(cuadros, tiempos, SALIDA / ARCHIVO)
    print(f"Listo: {SALIDA / ARCHIVO}")
    if "--revision" in sys.argv:
        pg.hoja(cuadros, SALIDA / "curl-polea-alta-revision.png", 540)
        print(f"Revisión: {SALIDA / 'curl-polea-alta-revision.png'}")


if __name__ == "__main__":
    main()
