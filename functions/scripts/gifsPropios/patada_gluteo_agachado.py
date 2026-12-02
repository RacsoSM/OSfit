"""Genera el GIF de "Patada de glúteo en polea agachado", en estilo pictograma.

El dataset solo trae la patada de pie (0228, "cable standing hip extension", que ya es la
"Patada de glúteo en polea" del banco). Esta es inclinada al frente, con las manos en la
torre, como la pidió el entrenador (2026-12-02), así que se dibuja (ver `pictograma.py`).

De perfil, mirando a la izquierda, hacia la torre. La pierna de atrás (la de apoyo) queda
fija; la de adelante lleva la tobillera y patea hacia atrás y arriba, con el cable a la polea
baja de la torre.

Uso, desde `functions/`:

    python3 -I scripts/gifsPropios/patada_gluteo_agachado.py [--revision]

Deja `scripts/salida/propios/patada-gluteo-agachado.gif` (ignorada por git). Requiere Pillow.
"""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import pictograma as pg  # noqa: E402

SALIDA = Path(__file__).resolve().parent.parent / "salida" / "propios"
ARCHIVO = "patada-gluteo-agachado.gif"

PISO = 160.0
CADERA = (92.0, 100.0)
HOMBRO = (57.0, 80.0)
TORSO_ANGULO = math.degrees(math.atan2(HOMBRO[1] - CADERA[1], HOMBRO[0] - CADERA[0]))
MUSLO, PIERNA, BRAZO, ANTEBRAZO = 36.0, 34.0, 24.0, 22.0
TOBILLO_APOYO = (80.0, 154.0)
AGARRE = (29.0, 98.0)
POLEA = (22.0, 151.0)
TORRE = (6.0, 22.0)
MUSLO_ANGULO = (125.0, -6.0)   # de la cadera a la rodilla (90 = abajo, 0 = atrás)
DOBLEZ = (95.0, 12.0)          # cuánto se dobla la rodilla


def unidad(a: float) -> tuple[float, float]:
    return math.cos(math.radians(a)), math.sin(math.radians(a))


def cuadro(t: float):
    c = pg.Lienzo()
    am = MUSLO_ANGULO[0] + (MUSLO_ANGULO[1] - MUSLO_ANGULO[0]) * t
    ap = am - (DOBLEZ[0] + (DOBLEZ[1] - DOBLEZ[0]) * t)  # la rodilla dobla llevando el pie atrás
    um, up = unidad(am), unidad(ap)
    rodilla = (CADERA[0] + MUSLO * um[0], CADERA[1] + MUSLO * um[1])
    tobillo = (rodilla[0] + PIERNA * up[0], rodilla[1] + PIERNA * up[1])

    # La torre, a la izquierda, con su agarradera y la polea baja; las pesas suben.
    x0, x1 = TORRE
    c.tubo([(x0, PISO), (x0, 20)], 2.2, pg.METAL, pg.METAL_OSCURO, 0.6)
    c.tubo([(x1, PISO), (x1, 20)], 2.2, pg.METAL, pg.METAL_OSCURO, 0.6)
    c.tubo([(x0 - 3, 18), (x1 + 3, 18)], 3.0, pg.METAL, pg.METAL_OSCURO, 0.6)
    c.tubo([(x0 - 5, PISO), (x1 + 14, PISO)], 2.4, pg.METAL, pg.METAL_OSCURO, 0.6)
    sube = 12 * t
    for n in range(8):
        y = PISO - 40 - n * 4.2 - (sube if n >= 5 else 0)
        c.caja(((x0 + x1) / 2, y), x1 - x0 - 6, 3.4, 0, pg.PESAS, pg.CONTORNO)
    c.tubo([(x1, AGARRE[1]), (AGARRE[0] + 3, AGARRE[1])], 2.0, pg.METAL, pg.METAL_OSCURO, 0.6)
    c.circulo(POLEA, 3.6, pg.METAL_OSCURO, pg.CONTORNO, 0.6)

    # Pierna de apoyo (la de atrás) y brazo de atrás.
    lejos = (3, -3)
    cad = (CADERA[0] + lejos[0], CADERA[1] + lejos[1])
    tob = (TOBILLO_APOYO[0] + lejos[0], TOBILLO_APOYO[1] + lejos[1])
    rod = pg.codo(cad, tob, MUSLO, PIERNA, +1)
    c.tubo([cad, rod], 6.0, pg.PIEL_LEJOS, pg.CONTORNO)
    c.tubo([rod, tob], 4.4, pg.PIEL_LEJOS, pg.CONTORNO)
    c.tubo([tob, (tob[0] - 12, tob[1] + 3)], 2.8, pg.PIEL_LEJOS, pg.CONTORNO)

    def brazo(desp, color):
        hom = (HOMBRO[0] + desp[0], HOMBRO[1] + desp[1])
        m = (AGARRE[0] + desp[0], AGARRE[1] + desp[1])
        co = pg.codo(hom, m, BRAZO, ANTEBRAZO, +1)
        c.tubo([hom, co], 3.8, color, pg.CONTORNO)
        c.tubo([co, m], 3.2, color, pg.CONTORNO)
        c.circulo(m, 3.4, color, pg.CONTORNO)

    brazo(lejos, pg.PIEL_LEJOS)
    # El cable, de la polea baja a la tobillera.
    c.tubo([POLEA, tobillo], 0.7, pg.CONTORNO)
    # Torso inclinado, cabeza adelante.
    c.tubo([CADERA, HOMBRO], 8.5, pg.PIEL, pg.CONTORNO)
    cabeza = (HOMBRO[0] + 12 * unidad(TORSO_ANGULO + 15)[0], HOMBRO[1] + 12 * unidad(TORSO_ANGULO + 15)[1])
    c.tubo([HOMBRO, cabeza], 3.6, pg.PIEL, pg.CONTORNO)
    c.circulo(cabeza, 8.0, pg.PIEL, pg.CONTORNO)
    # La pierna que patea, con el glúteo en rojo.
    c.tubo([rodilla, tobillo], 4.4, pg.PIEL, pg.CONTORNO)
    c.tubo([tobillo, (tobillo[0] - 4 * up[1] + 2 * up[0], tobillo[1] + 4 * up[0] + 2 * up[1])], 2.8, pg.PIEL, pg.CONTORNO)
    c.tubo([CADERA, rodilla], 6.2, pg.PIEL, pg.CONTORNO)
    c.circulo((CADERA[0] + 3, CADERA[1] - 2), 7.0, pg.MUSCULO, pg.CONTORNO)
    # La tobillera.
    a = (tobillo[0] - 2.2 * up[0], tobillo[1] - 2.2 * up[1])
    c.tubo([(a[0] - 4.6 * up[1], a[1] + 4.6 * up[0]), (a[0] + 4.6 * up[1], a[1] - 4.6 * up[0])], 2.0, pg.COJIN)
    brazo((0, 0), pg.PIEL)
    return c.cuadro()


def main() -> None:
    cuadros, tiempos = pg.animar(cuadro, quieto_abajo=500, quieto_arriba=600, paso_ms=70)
    SALIDA.mkdir(parents=True, exist_ok=True)
    pg.guardar(cuadros, tiempos, SALIDA / ARCHIVO)
    print(f"Listo: {SALIDA / ARCHIVO}")
    if "--revision" in sys.argv:
        pg.hoja(cuadros, SALIDA / "patada-agachado-revision.png", 540)
        print(f"Revisión: {SALIDA / 'patada-agachado-revision.png'}")


if __name__ == "__main__":
    main()
