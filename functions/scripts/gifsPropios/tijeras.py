"""Genera el GIF de "Tijeras" (abdomen), en estilo pictograma (ver `pictograma.py`).

El dataset solo trae "flutter kicks" (0459) boca abajo en un banco, para glúteo; las tijeras
de abdomen son boca arriba: acostado en la colchoneta, la cabeza y los hombros apenas
despegados, las manos bajo la cadera, y las piernas estiradas suben y bajan alternadas sin
tocar el piso.

De perfil, la cabeza a la derecha. La pose 0 tiene la pierna de adelante arriba y la de atrás
abajo; la pose 1, al revés.

Uso, desde `functions/`:

    python3 -I scripts/gifsPropios/tijeras.py [--revision]

Deja `scripts/salida/propios/tijeras-abdomen.gif` (ignorada por git). Requiere Pillow.
"""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import pictograma as pg  # noqa: E402

SALIDA = Path(__file__).resolve().parent.parent / "salida" / "propios"
ARCHIVO = "tijeras-abdomen.gif"

PISO = 118.0         # la cara de arriba de la colchoneta
CADERA = (84.0, 110.0)
HOMBRO = (126.0, 106.0)
LARGO_PIERNA = 68.0
ALTO, BAJO = 34.0, 10.0  # grados sobre el piso de cada pierna


def unidad(a: float) -> tuple[float, float]:
    return math.cos(math.radians(a)), math.sin(math.radians(a))


def cuadro(t: float):
    c = pg.Lienzo()
    c.caja((100, PISO + 3), 140, 6, 0, pg.COJIN)

    def pierna(angulo, desp, color):
        cad = (CADERA[0] + desp[0], CADERA[1] + desp[1])
        d = unidad(180 + angulo)  # hacia la izquierda y arriba
        rod = (cad[0] + d[0] * LARGO_PIERNA * 0.52, cad[1] + d[1] * LARGO_PIERNA * 0.52)
        tob = (cad[0] + d[0] * LARGO_PIERNA, cad[1] + d[1] * LARGO_PIERNA)
        pie = (tob[0] - 2, tob[1] - 7)  # la punta hacia arriba
        c.tubo([rod, tob], 4.4, color, pg.CONTORNO)
        c.tubo([tob, pie], 2.8, color, pg.CONTORNO)
        c.tubo([cad, rod], 6.0, color, pg.CONTORNO)

    adelante = ALTO + (BAJO - ALTO) * t
    atras = BAJO + (ALTO - BAJO) * t
    pierna(atras, (3, -3), pg.PIEL_LEJOS)
    # Brazo de atrás, a lo largo del cuerpo, la mano bajo la cadera.
    c.tubo([(HOMBRO[0] + 3, HOMBRO[1] - 1), (106, 115), (88, 116)], 3.4, pg.PIEL_LEJOS, pg.CONTORNO)
    c.tubo([CADERA, HOMBRO], 8.5, pg.PIEL, pg.CONTORNO)
    # El abdomen, el que trabaja: la mitad de arriba del tronco, cerca de la cadera.
    c.tubo([(CADERA[0] + 6, CADERA[1] - 4.5), (HOMBRO[0] - 14, HOMBRO[1] - 5)], 4.0, pg.MUSCULO)
    # Cabeza apenas despegada del piso.
    cabeza = (HOMBRO[0] + 11, HOMBRO[1] - 6)
    c.tubo([HOMBRO, cabeza], 3.6, pg.PIEL, pg.CONTORNO)
    c.circulo(cabeza, 8.0, pg.PIEL, pg.CONTORNO)
    pierna(adelante, (0, 0), pg.PIEL)
    c.tubo([HOMBRO, (106, 115), (88, 117)], 3.6, pg.PIEL, pg.CONTORNO)
    c.circulo((87, 117), 3.2, pg.PIEL, pg.CONTORNO)
    return c.cuadro()


def main() -> None:
    cuadros, tiempos = pg.animar(cuadro, pasos=6, quieto_abajo=180, quieto_arriba=180, paso_ms=60)
    SALIDA.mkdir(parents=True, exist_ok=True)
    pg.guardar(cuadros, tiempos, SALIDA / ARCHIVO)
    print(f"Listo: {SALIDA / ARCHIVO}")
    if "--revision" in sys.argv:
        pg.hoja(cuadros, SALIDA / "tijeras-revision.png", 540)
        print(f"Revisión: {SALIDA / 'tijeras-revision.png'}")


if __name__ == "__main__":
    main()
