"""Genera el GIF de "Hip thrust en máquina de discos", en estilo pictograma (ver `pictograma.py`).

Es la misma figura y el mismo movimiento que `hip_thrust_maquina.py` (la de torre de pesas),
pero la palanca se carga con discos (entrenador, 2026-12-02). Para que se vean los discos de
los dos lados, la máquina se dibuja un poco de lado, con una proyección oblicua: una palanca
a cada lado de la cadera, del pivote de adelante al cojín, con un cuerno de discos cada una.

Uso, desde `functions/`:

    python3 -I scripts/gifsPropios/hip_thrust_discos.py [--revision]

Deja `scripts/salida/propios/hip-thrust-maquina-discos.gif` (ignorada por git). Requiere Pillow.
"""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import pictograma as pg  # noqa: E402

SALIDA = Path(__file__).resolve().parent.parent / "salida" / "propios"
ARCHIVO = "hip-thrust-maquina-discos.gif"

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


# Proyección oblicua: z es la profundidad (negativo = del lado de acá).
OBLICUO = (0.28, -0.72)      # vista desde arriba y adelante: lo de acá baja, lo de allá sube
PALANCA_Z = 15.0             # las palancas, a los lados de la cadera
CUERNO_Z = 45.0              # hasta dónde sale el cuerno de los discos
CUERNO_EN = 0.05             # el cuerno, cerca del pivote: sube con la cadera, lejos del cuerpo
DESPLAZA = 14.0              # todo el dibujo se corre a la derecha para que quepan los discos
DISCOS = ((32.0, 13.5), (38.0, 10.0))  # (z, radio), del cuerpo hacia afuera


class Lienzo(pg.Lienzo):
    def _p(self, p):
        return (p[0] + DESPLAZA) * pg.ESCALA, p[1] * pg.ESCALA


def P(p: tuple[float, float], z: float) -> tuple[float, float]:
    return p[0] + OBLICUO[0] * z, p[1] + OBLICUO[1] * z


LEJOS = P((0.0, 0.0), 9.0)   # brazo y pierna de allá


def losa(c, centro, largo, angulo, ancho):
    """Un cojín plano visto desde arriba: la tapa (un paralelogramo) y el canto de acá."""
    u = unidad(angulo)
    a = (centro[0] - u[0] * largo / 2, centro[1] - u[1] * largo / 2)
    b = (centro[0] + u[0] * largo / 2, centro[1] + u[1] * largo / 2)
    tapa = [P(a, ancho), P(b, ancho), P(b, -ancho), P(a, -ancho)]
    c.poligono(tapa, (66, 66, 72), pg.CONTORNO)
    c.tubo([P(a, -ancho), P(b, -ancho)], 2.0, pg.COJIN)


def unidad(a: float) -> tuple[float, float]:
    return math.cos(math.radians(a)), math.sin(math.radians(a))


def cuadro(t: float):
    c = Lienzo()
    s = pg.mezcla(*HOMBRO, t)
    ang = TORSO_ANGULO[0] + (TORSO_ANGULO[1] - TORSO_ANGULO[0]) * t
    dx, dy = unidad(ang)
    cadera = (s[0] + TORSO * dx, s[1] + TORSO * dy)
    u = (-dx, -dy)              # de cadera a hombro
    arriba = (u[1], -u[0])       # el frente del cuerpo
    cojin = (cadera[0] + arriba[0] * 11 + u[0] * 2, cadera[1] + arriba[1] * 11 + u[1] * 2)
    mano = (cojin[0] + arriba[0] * 1 - u[0] * 1, cojin[1] + arriba[1] * 1 - u[1] * 1)

    # --- La máquina. Vista un poco de lado (proyección oblicua): lo que está del lado de acá
    # (z < 0) se corre abajo a la izquierda; lo de allá, arriba a la derecha. Hay una palanca a
    # cada lado del cuerpo, del pivote al cojín, y en cada una un cuerno con discos.
    cuerno = (PIVOTE[0] + (cojin[0] - PIVOTE[0]) * CUERNO_EN, PIVOTE[1] + (cojin[1] - PIVOTE[1]) * CUERNO_EN)

    def lado_palanca(z, cerca):
        zl = z * PALANCA_Z
        c.tubo([P((PIVOTE[0], PISO), zl), P(PIVOTE, zl)], 2.6, pg.METAL, pg.METAL_OSCURO, 0.6)
        c.tubo([P(PIVOTE, zl), P(cojin, zl)], 2.4, pg.METAL, pg.METAL_OSCURO, 0.6)
        c.circulo(P(PIVOTE, zl), 3.6, pg.METAL_OSCURO, pg.CONTORNO, 0.6)
        c.tubo([P(cuerno, zl), P(cuerno, z * CUERNO_Z)], 2.0, pg.METAL, pg.METAL_OSCURO, 0.6)
        discos = list(DISCOS) if cerca else list(reversed(DISCOS))
        for zd, r in discos:
            centro = P(cuerno, z * zd)
            c.circulo(centro, r, pg.PESAS, pg.CONTORNO, 0.8)
            c.circulo(centro, r * 0.55, (110, 112, 118), pg.CONTORNO, 0.5)
            c.circulo(centro, 2.0, pg.METAL, pg.CONTORNO, 0.5)

    lado_palanca(+1, False)   # la de allá, detrás de todo
    # Piso, asiento, respaldo y plataforma (al centro).
    # La base: un riel a cada lado y travesaños, en el piso.
    for z in (PALANCA_Z, -PALANCA_Z):
        c.tubo([P((18, PISO), z), P((150, PISO), z)], 2.4, pg.METAL, pg.METAL_OSCURO, 0.6)
    for x in (PIVOTE[0], 146):
        c.tubo([P((x, PISO), PALANCA_Z), P((x, PISO), -PALANCA_Z)], 2.4, pg.METAL, pg.METAL_OSCURO, 0.6)
    c.tubo([(PIVOTE[0], 124), (PLATAFORMA[0][0] + 4, PLATAFORMA[0][1] + 2)], 2.0, pg.METAL, pg.METAL_OSCURO, 0.6)
    c.tubo([(ASIENTO[0], PISO), (ASIENTO[0], ASIENTO[1])], 2.6, pg.METAL, pg.METAL_OSCURO, 0.6)
    c.tubo([(ASIENTO[0] + 8, ASIENTO[1] + 2), (RESPALDO[0][0] + 2, RESPALDO[0][1] + 4), (146, PISO)], 2.4, pg.METAL, pg.METAL_OSCURO, 0.6)
    losa(c, ASIENTO, 26, 0, 13)
    losa(c, RESPALDO[0], 32, RESPALDO[1], 13)
    losa(c, PLATAFORMA[0], 30, PLATAFORMA[1], 15)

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

    brazo(LEJOS, pg.PIEL_LEJOS)
    pierna(LEJOS, pg.PIEL_LEJOS)
    c.tubo([cadera, s], 8.5, pg.PIEL, pg.CONTORNO)
    # Glúteo, el músculo que trabaja: abajo y atrás de la cadera.
    abajo = (-arriba[0], -arriba[1])
    c.circulo((cadera[0] + abajo[0] * 3 - u[0] * 1, cadera[1] + abajo[1] * 3 - u[1] * 1), 7.2, pg.MUSCULO, pg.CONTORNO)
    cabeza = (s[0] + 12 * unidad(math.degrees(math.atan2(u[1], u[0])) - 28)[0],
              s[1] + 12 * unidad(math.degrees(math.atan2(u[1], u[0])) - 28)[1])
    c.tubo([s, cabeza], 3.6, pg.PIEL, pg.CONTORNO)
    c.circulo(cabeza, 8.0, pg.PIEL, pg.CONTORNO)
    cad, rod = pierna((0, 0), pg.PIEL)
    # El cojín sobre la cadera, a lo ancho (de una palanca a la otra), la mano de adelante en
    # él y la palanca de acá, con sus discos, delante de todo.
    c.tubo([P(cojin, PALANCA_Z), P(cojin, -PALANCA_Z)], 7.5, pg.COJIN)
    c.circulo(P(cojin, -PALANCA_Z), 7.5, (60, 60, 66))
    c.circulo(P(cojin, -PALANCA_Z), 2.6, pg.METAL)
    brazo((0, 0), pg.PIEL)
    lado_palanca(-1, True)
    return c.cuadro()


def main() -> None:
    cuadros, tiempos = pg.animar(cuadro)
    SALIDA.mkdir(parents=True, exist_ok=True)
    pg.guardar(cuadros, tiempos, SALIDA / ARCHIVO)
    print(f"Listo: {SALIDA / ARCHIVO}")
    if "--revision" in sys.argv:
        pg.hoja(cuadros, SALIDA / "hip-thrust-discos-revision.png", 540)
        print(f"Revisión: {SALIDA / 'hip-thrust-discos-revision.png'}")


if __name__ == "__main__":
    main()
