"""Genera el GIF de "Hip thrust en máquina", en estilo pictograma (ver `pictograma.py`).

El dataset no trae nada parecido a esta máquina (respaldo, asiento, plataforma alta para los
pies, cojín sobre la cadera y torre de pesas); derivarla de 0058 o 1409 no convenció al
entrenador (2026-12-02), así que se dibuja desde cero, de perfil, como la foto que mandó.

La figura tiene la cabeza a la derecha y los pies a la izquierda. Por pose se dan el ángulo del
torso y el hombro (que gira sobre el respaldo); tobillos fijos en la plataforma. Rodillas y
codos salen solos.

Uso, desde `functions/`:

    python3 -I scripts/gifsPropios/hip_thrust_maquina.py             # el GIF
    python3 -I scripts/gifsPropios/hip_thrust_maquina.py --revision  # además, hoja ampliada

Deja `scripts/salida/propios/hip-thrust-maquina.gif` (ignorada por git). Requiere Pillow.
"""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import pictograma as pg  # noqa: E402

SALIDA = Path(__file__).resolve().parent.parent / "salida" / "propios"
ARCHIVO = "hip-thrust-maquina.gif"

PISO = 160.0
HOMBRO = ((128.0, 80.0), (130.0, 80.0))  # abajo, arriba
TORSO_ANGULO = (135.0, 178.0)             # de hombro a cadera, en grados (0 = derecha, y hacia abajo)
TORSO = 44.0
MUSLO, PIERNA, BRAZO, ANTEBRAZO = 36.0, 34.0, 24.0, 22.0
TOBILLO = (52.0, 112.0)
PUNTA = (39.0, 115.0)
PIVOTE = (30.0, 95.0)  # donde gira la palanca del cojín, en el poste de adelante
RESPALDO = ((129.0, 93.0), -24.0)  # centro y ángulo
ASIENTO = (102.0, 124.0)
PLATAFORMA = ((44.0, 119.0), -12.0)
TORRE = (96.0, 124.0)  # x de sus dos postes


def unidad(a: float) -> tuple[float, float]:
    return math.cos(math.radians(a)), math.sin(math.radians(a))


def cuadro(t: float):
    c = pg.Lienzo()
    s = pg.mezcla(*HOMBRO, t)
    ang = TORSO_ANGULO[0] + (TORSO_ANGULO[1] - TORSO_ANGULO[0]) * t
    dx, dy = unidad(ang)
    cadera = (s[0] + TORSO * dx, s[1] + TORSO * dy)
    u = (-dx, -dy)              # de cadera a hombro
    arriba = (u[1], -u[0])       # el frente del cuerpo
    cojin = (cadera[0] + arriba[0] * 11 + u[0] * 2, cadera[1] + arriba[1] * 11 + u[1] * 2)
    mano = (cojin[0] + arriba[0] * 1 - u[0] * 1, cojin[1] + arriba[1] * 1 - u[1] * 1)

    # --- La máquina, detrás. Torre de pesas: las de arriba suben con la cadera.
    x0, x1 = TORRE
    c.tubo([(x0, PISO), (x0, 22)], 2.2, pg.METAL, pg.METAL_OSCURO, 0.6)
    c.tubo([(x1, PISO), (x1, 22)], 2.2, pg.METAL, pg.METAL_OSCURO, 0.6)
    c.tubo([(x0 - 3, 20), (x1 + 3, 20)], 3.0, pg.METAL, pg.METAL_OSCURO, 0.6)
    sube = 14 * t
    for n in range(8):
        y = PISO - 5 - n * 4.2 - (sube if n >= 5 else 0)
        c.caja(((x0 + x1) / 2, y), x1 - x0 - 6, 3.4, 0, pg.PESAS, pg.CONTORNO)
    # Piso, poste de adelante (pivote y plataforma), asiento y respaldo.
    c.tubo([(22, PISO), (150, PISO)], 2.6, pg.METAL, pg.METAL_OSCURO, 0.6)
    c.tubo([(PIVOTE[0], PISO), PIVOTE], 2.6, pg.METAL, pg.METAL_OSCURO, 0.6)
    c.tubo([(PIVOTE[0], 124), (PLATAFORMA[0][0] + 4, PLATAFORMA[0][1] + 2)], 2.0, pg.METAL, pg.METAL_OSCURO, 0.6)
    c.tubo([(ASIENTO[0], PISO), (ASIENTO[0], ASIENTO[1])], 2.6, pg.METAL, pg.METAL_OSCURO, 0.6)
    c.tubo([(ASIENTO[0] + 8, ASIENTO[1] + 2), (RESPALDO[0][0] + 2, RESPALDO[0][1] + 4), (146, PISO)], 2.4, pg.METAL, pg.METAL_OSCURO, 0.6)
    c.caja(ASIENTO, 26, 6, 0, pg.COJIN)
    c.caja(RESPALDO[0], 32, 8, RESPALDO[1], pg.COJIN)
    # La palanca, del pivote al cojín (del lado de atrás de las piernas).
    c.tubo([PIVOTE, cojin], 2.2, pg.METAL, pg.METAL_OSCURO, 0.6)
    c.circulo(PIVOTE, 3.6, pg.METAL_OSCURO, pg.CONTORNO, 0.6)
    c.caja(PLATAFORMA[0], 30, 4, PLATAFORMA[1], pg.COJIN)

    # --- La figura. Primero brazo y pierna de atrás, un poco corridos.
    def pierna(desp, color):
        cad = (cadera[0] + desp[0], cadera[1] + desp[1])
        tob = (TOBILLO[0] + desp[0], TOBILLO[1] + desp[1])
        rod = pg.codo(cad, tob, MUSLO, PIERNA, +1)
        c.tubo([cad, rod], 6.0, color, pg.CONTORNO)
        c.tubo([rod, tob], 4.4, color, pg.CONTORNO)
        c.tubo([tob, (PUNTA[0] + desp[0], PUNTA[1] + desp[1])], 2.8, color, pg.CONTORNO)
        return cad, rod

    def brazo(desp, color):
        hom = (s[0] + desp[0], s[1] + desp[1])
        m = (mano[0] + desp[0], mano[1] + desp[1])
        co = pg.codo(hom, m, BRAZO, ANTEBRAZO, -1)
        c.tubo([hom, co], 3.8, color, pg.CONTORNO)
        c.tubo([co, m], 3.2, color, pg.CONTORNO)
        c.circulo(m, 3.4, color, pg.CONTORNO)

    brazo((3, -3), pg.PIEL_LEJOS)
    pierna((3, -3), pg.PIEL_LEJOS)
    c.tubo([cadera, s], 8.5, pg.PIEL, pg.CONTORNO)
    # Glúteo, el músculo que trabaja: abajo y atrás de la cadera.
    abajo = (-arriba[0], -arriba[1])
    c.circulo((cadera[0] + abajo[0] * 3 - u[0] * 1, cadera[1] + abajo[1] * 3 - u[1] * 1), 7.2, pg.MUSCULO, pg.CONTORNO)
    cabeza = (s[0] + 12 * unidad(math.degrees(math.atan2(u[1], u[0])) - 28)[0],
              s[1] + 12 * unidad(math.degrees(math.atan2(u[1], u[0])) - 28)[1])
    c.tubo([s, cabeza], 3.6, pg.PIEL, pg.CONTORNO)
    c.circulo(cabeza, 8.0, pg.PIEL, pg.CONTORNO)
    cad, rod = pierna((0, 0), pg.PIEL)
    # El cojín sobre la cadera, y la mano de adelante en su agarradera.
    c.circulo(cojin, 8.5, pg.COJIN)
    c.circulo(cojin, 5.0, (60, 60, 66))
    c.circulo(cojin, 2.6, pg.METAL)
    brazo((0, 0), pg.PIEL)
    return c.cuadro()


def main() -> None:
    cuadros, tiempos = pg.animar(cuadro)
    SALIDA.mkdir(parents=True, exist_ok=True)
    pg.guardar(cuadros, tiempos, SALIDA / ARCHIVO)
    print(f"Listo: {SALIDA / ARCHIVO}")
    if "--revision" in sys.argv:
        pg.hoja(cuadros, SALIDA / "hip-thrust-revision.png", 540)
        print(f"Revisión: {SALIDA / 'hip-thrust-revision.png'}")


if __name__ == "__main__":
    main()
