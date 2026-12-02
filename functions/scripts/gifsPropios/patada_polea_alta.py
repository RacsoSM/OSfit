"""Genera el GIF de "Patada de glúteo en polea alta (bajando la pierna)", en estilo pictograma.

Entrenador, 2026-12-02: "una nueva patada pero que sea como con el pie muy arriba y el
movimiento sea más que nada bajarlo, no hacer la patada hacia atrás". El dataset no la trae
(las extensiones de cadera, 0228 y 0980, jalan de una polea baja y patean atrás), así que se
dibuja (ver `pictograma.py`).

De perfil, de pie, mirando a la izquierda, hacia la torre. El cable baja de la polea alta a la
tobillera: la pierna empieza levantada al frente, con el pie muy arriba, y la baja estirada
hasta quedar junto a la de apoyo (extensión de cadera contra el cable que jala hacia arriba).

Uso, desde `functions/`:

    python3 -I scripts/gifsPropios/patada_polea_alta.py [--revision]

Deja `scripts/salida/propios/patada-polea-alta.gif` (ignorada por git). Requiere Pillow.
"""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import pictograma as pg  # noqa: E402

SALIDA = Path(__file__).resolve().parent.parent / "salida" / "propios"
ARCHIVO = "patada-polea-alta.gif"

PISO = 160.0
CADERA = (104.0, 86.0)
HOMBRO = (102.0, 50.0)
MUSLO, PIERNA, BRAZO, ANTEBRAZO = 36.0, 34.0, 24.0, 22.0
TOBILLO_APOYO = (106.0, 155.0)
AGARRE = (64.0, 72.0)
POLEA = (22.0, 26.0)
TORRE = (6.0, 22.0)
MUSLO_ANGULO = (186.0, 84.0)   # de la cadera a la rodilla (90 = abajo, 180 = al frente)
DOBLEZ = (14.0, 2.0)           # cuánto se dobla la rodilla


def unidad(a: float) -> tuple[float, float]:
    return math.cos(math.radians(a)), math.sin(math.radians(a))


def cuadro(t: float):
    c = pg.Lienzo()
    am = MUSLO_ANGULO[0] + (MUSLO_ANGULO[1] - MUSLO_ANGULO[0]) * t
    ap = am - (DOBLEZ[0] + (DOBLEZ[1] - DOBLEZ[0]) * t)
    um, up = unidad(am), unidad(ap)
    rodilla = (CADERA[0] + MUSLO * um[0], CADERA[1] + MUSLO * um[1])
    tobillo = (rodilla[0] + PIERNA * up[0], rodilla[1] + PIERNA * up[1])

    # La torre, a la izquierda, con la polea arriba y una agarradera; las pesas suben al bajar.
    x0, x1 = TORRE
    c.tubo([(x0, PISO), (x0, 20)], 2.2, pg.METAL, pg.METAL_OSCURO, 0.6)
    c.tubo([(x1, PISO), (x1, 20)], 2.2, pg.METAL, pg.METAL_OSCURO, 0.6)
    c.tubo([(x0 - 3, 18), (x1 + 3, 18)], 3.0, pg.METAL, pg.METAL_OSCURO, 0.6)
    c.tubo([(x0 - 5, PISO), (x1 + 14, PISO)], 2.4, pg.METAL, pg.METAL_OSCURO, 0.6)
    sube = 14 * t
    for n in range(8):
        y = PISO - 6 - n * 4.2 - (sube if n >= 5 else 0)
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
    c.tubo([tob, (tob[0] - 10, tob[1] + 3)], 2.8, pg.PIEL_LEJOS, pg.CONTORNO)

    def brazo(desp, color):
        hom = (HOMBRO[0] + desp[0], HOMBRO[1] + desp[1])
        m = (AGARRE[0] + desp[0], AGARRE[1] + desp[1])
        co = pg.codo(hom, m, BRAZO, ANTEBRAZO, +1)
        c.tubo([hom, co], 3.8, color, pg.CONTORNO)
        c.tubo([co, m], 3.2, color, pg.CONTORNO)
        c.circulo(m, 3.4, color, pg.CONTORNO)

    brazo(lejos, pg.PIEL_LEJOS)
    # El cable, de la polea alta a la tobillera.
    c.tubo([POLEA, tobillo], 0.7, pg.CONTORNO)
    # Torso derecho, cabeza arriba.
    c.tubo([CADERA, HOMBRO], 8.5, pg.PIEL, pg.CONTORNO)
    cabeza = (HOMBRO[0] - 2, HOMBRO[1] - 13)
    c.tubo([HOMBRO, cabeza], 3.6, pg.PIEL, pg.CONTORNO)
    c.circulo(cabeza, 8.0, pg.PIEL, pg.CONTORNO)
    # La pierna que trabaja, con el glúteo en rojo.
    c.tubo([rodilla, tobillo], 4.4, pg.PIEL, pg.CONTORNO)
    c.tubo([tobillo, pie_de(tobillo, up)], 2.8, pg.PIEL, pg.CONTORNO)
    c.tubo([CADERA, rodilla], 6.2, pg.PIEL, pg.CONTORNO)
    c.circulo((CADERA[0] + 4, CADERA[1] - 1), 7.0, pg.MUSCULO, pg.CONTORNO)
    # La tobillera.
    a = (tobillo[0] - 2.2 * up[0], tobillo[1] - 2.2 * up[1])
    c.tubo([(a[0] - 4.6 * up[1], a[1] + 4.6 * up[0]), (a[0] + 4.6 * up[1], a[1] - 4.6 * up[0])], 2.0, pg.COJIN)
    brazo((0, 0), pg.PIEL)
    return c.cuadro()


def pie_de(tobillo, up):
    """La planta, perpendicular a la espinilla y hacia el frente (la izquierda)."""
    perp = (up[1], -up[0])            # la espinilla girada 90°
    if perp[0] > 0:
        perp = (-perp[0], -perp[1])
    return (tobillo[0] + 9 * perp[0] + 1.5 * up[0], tobillo[1] + 9 * perp[1] + 1.5 * up[1])


def main() -> None:
    cuadros, tiempos = pg.animar(cuadro, quieto_abajo=600, quieto_arriba=500, paso_ms=70)
    SALIDA.mkdir(parents=True, exist_ok=True)
    pg.guardar(cuadros, tiempos, SALIDA / ARCHIVO)
    print(f"Listo: {SALIDA / ARCHIVO}")
    if "--revision" in sys.argv:
        pg.hoja(cuadros, SALIDA / "patada-polea-alta-revision.png", 540)
        print(f"Revisión: {SALIDA / 'patada-polea-alta-revision.png'}")


if __name__ == "__main__":
    main()
