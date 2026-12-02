"""Genera el GIF de "Belt squat" en máquina, en estilo pictograma (ver `pictograma.py`).

Reemplaza al de 0852 (entrenador, 2026-12-02: "ya hay una belt squat pero la reemplazaremos
por esta", con la foto de una máquina de palanca): de pie sobre la plataforma, el cinturón en
la cadera colgado de la palanca que pivota adelante, las manos en las agarraderas.

De perfil, mirando a la izquierda. Por pose: la cadera y el ángulo del torso; tobillos y manos
fijos. Rodillas y codos salen solos.

Uso, desde `functions/`:

    python3 -I scripts/gifsPropios/belt_squat.py [--revision]

Deja `scripts/salida/propios/belt-squat-maquina.gif` (ignorada por git). Requiere Pillow.
"""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import pictograma as pg  # noqa: E402

SALIDA = Path(__file__).resolve().parent.parent / "salida" / "propios"
ARCHIVO = "belt-squat-maquina.gif"

PISO = 160.0
PLATAFORMA = 152.0  # su cara de arriba
CADERA = ((93.0, 78.0), (105.0, 118.0))   # de pie, abajo
TORSO_ANGULO = (-95.0, -110.0)            # de cadera a hombro, grados
TORSO = 44.0
MUSLO, PIERNA, BRAZO, ANTEBRAZO = 36.0, 34.0, 24.0, 22.0
TOBILLO = (90.0, 146.0)
PUNTA = (77.0, 149.0)
AGARRE = (60.0, 66.0)
PIVOTE = (30.0, 146.0)
PALANCA = 75.0
PALANCA_ANGULO = (-28.0, -7.0)  # del pivote hacia la cadera


def unidad(a: float) -> tuple[float, float]:
    return math.cos(math.radians(a)), math.sin(math.radians(a))


def cuadro(t: float):
    c = pg.Lienzo()
    cadera = pg.mezcla(*CADERA, t)
    ang = TORSO_ANGULO[0] + (TORSO_ANGULO[1] - TORSO_ANGULO[0]) * t
    u = unidad(ang)
    hombro = (cadera[0] + TORSO * u[0], cadera[1] + TORSO * u[1])
    pa = unidad(PALANCA_ANGULO[0] + (PALANCA_ANGULO[1] - PALANCA_ANGULO[0]) * t)
    punta = (PIVOTE[0] + PALANCA * pa[0], PIVOTE[1] + PALANCA * pa[1])

    # La máquina de atrás: plataforma, poste con agarraderas.
    c.caja((92, (PLATAFORMA + PISO) / 2), 128, PISO - PLATAFORMA, 0, pg.COJIN)
    c.caja((92, PLATAFORMA + 1), 128, 2, 0, pg.METAL_OSCURO)
    c.tubo([(44, PLATAFORMA), (44, 58)], 2.8, pg.METAL, pg.METAL_OSCURO, 0.6)
    c.tubo([(44, 62), (AGARRE[0] + 2, AGARRE[1] - 1)], 2.2, pg.METAL, pg.METAL_OSCURO, 0.6)
    c.tubo([(AGARRE[0] + 2, AGARRE[1] - 1), (AGARRE[0] + 2, AGARRE[1] + 3)], 2.6, pg.COJIN)

    def pierna(desp, color, muslo_color):
        cad = (cadera[0] + desp[0], cadera[1] + desp[1])
        tob = (TOBILLO[0] + desp[0], TOBILLO[1] + desp[1])
        rod = pg.codo(cad, tob, MUSLO, PIERNA, +1)
        c.tubo([rod, tob], 4.4, color, pg.CONTORNO)
        c.tubo([tob, (PUNTA[0] + desp[0], PUNTA[1] + desp[1])], 2.8, color, pg.CONTORNO)
        c.tubo([cad, rod], 6.2, muslo_color, pg.CONTORNO)

    def brazo(desp, color):
        hom = (hombro[0] + desp[0], hombro[1] + desp[1])
        m = (AGARRE[0] + desp[0], AGARRE[1] + desp[1])
        co = pg.codo(hom, m, BRAZO, ANTEBRAZO, -1)
        c.tubo([hom, co], 3.8, color, pg.CONTORNO)
        c.tubo([co, m], 3.2, color, pg.CONTORNO)
        c.circulo(m, 3.4, color, pg.CONTORNO)

    brazo((3, -3), pg.PIEL_LEJOS)
    pierna((3, -3), pg.PIEL_LEJOS, pg.PIEL_LEJOS)
    # La palanca pasa entre las piernas: después de la de atrás, antes de la de adelante.
    c.tubo([PIVOTE, punta], 3.0, (232, 196, 60), pg.CONTORNO, 0.6)
    c.circulo(PIVOTE, 4.0, pg.METAL_OSCURO, pg.CONTORNO, 0.6)
    c.tubo([punta, cadera], 1.0, pg.METAL_OSCURO)  # la cadena
    c.tubo([cadera, hombro], 8.5, pg.PIEL, pg.CONTORNO)
    atras = (u[1], -u[0])  # hacia la espalda (derecha)
    c.circulo((cadera[0] + atras[0] * 3, cadera[1] + atras[1] * 3 + 1), 7.0, pg.MUSCULO, pg.CONTORNO)
    cabeza = (hombro[0] + 12 * unidad(ang - 18)[0], hombro[1] + 12 * unidad(ang - 18)[1])
    c.tubo([hombro, cabeza], 3.6, pg.PIEL, pg.CONTORNO)
    c.circulo(cabeza, 8.0, pg.PIEL, pg.CONTORNO)
    pierna((0, 0), pg.PIEL, pg.MUSCULO)  # el cuádriceps, el que trabaja
    # El cinturón en la cadera.
    c.tubo([(cadera[0] - atras[0] * 8, cadera[1] - atras[1] * 8), (cadera[0] + atras[0] * 8, cadera[1] + atras[1] * 8)], 2.0, pg.COJIN)
    brazo((0, 0), pg.PIEL)
    return c.cuadro()


def main() -> None:
    cuadros, tiempos = pg.animar(cuadro, quieto_abajo=600, quieto_arriba=600, paso_ms=80)
    SALIDA.mkdir(parents=True, exist_ok=True)
    pg.guardar(cuadros, tiempos, SALIDA / ARCHIVO)
    print(f"Listo: {SALIDA / ARCHIVO}")
    if "--revision" in sys.argv:
        pg.hoja(cuadros, SALIDA / "belt-squat-revision.png", 540)
        print(f"Revisión: {SALIDA / 'belt-squat-revision.png'}")


if __name__ == "__main__":
    main()
