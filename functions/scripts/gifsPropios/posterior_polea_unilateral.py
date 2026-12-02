"""Genera el GIF de "Deltoide posterior unilateral en polea", en estilo pictograma.

Entrenador, 2026-12-02: "un personaje de espaldas, jalando el cable de una polea por enfrente
de su cuerpo para espalda posterior". El dataset solo lo trae a dos brazos (0225, "cable
standing cross-over high reverse fly"), con las manos cruzadas al inicio: quitar un brazo
obliga a dibujar el otro entero, así que se dibuja en estilo pictograma (ver `pictograma.py`).

De espaldas. La polea está a la izquierda (del que mira), a la altura del hombro; el brazo
derecho empieza cruzado por delante del cuerpo (se asoma la mano del otro lado) y abre en
horizontal hasta quedar estirado a la derecha. El brazo se modela en 3D (un ángulo en el plano
horizontal) y se proyecta: mientras va por delante del cuerpo se dibuja detrás del torso.

Uso, desde `functions/`:

    python3 -I scripts/gifsPropios/posterior_polea_unilateral.py [--revision]

Deja `scripts/salida/propios/posterior-polea-unilateral.gif` (ignorada por git). Requiere Pillow.
"""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import pictograma as pg  # noqa: E402

SALIDA = Path(__file__).resolve().parent.parent / "salida" / "propios"
ARCHIVO = "posterior-polea-unilateral.gif"

PISO = 160.0
X = 104.0                     # el centro del cuerpo
HOMBRO_D = (X + 15, 62.0)     # el que trabaja (derecha del que mira)
HOMBRO_I = (X - 15, 62.0)
BRAZO = 44.0                  # hombro a mano, casi estirado
GIRO = (-152.0, -4.0)         # grados en el plano horizontal: 0 = a la derecha, −90 = al frente
POLEA = (14.0, 60.0)
TORRE = (6.0, 22.0)


def cuadro(t: float):
    c = pg.Lienzo()
    phi = math.radians(GIRO[0] + (GIRO[1] - GIRO[0]) * t)
    # Proyección: x a lo ancho; lo que va al frente casi no cambia la altura en pantalla.
    mano = (HOMBRO_D[0] + BRAZO * math.cos(phi), HOMBRO_D[1] + 2 + 3 * math.sin(phi))
    codo = (HOMBRO_D[0] + BRAZO * 0.5 * math.cos(phi), HOMBRO_D[1] + 3 + 2 * math.sin(phi))
    adelante = math.sin(phi) < -0.35  # el brazo va por delante del cuerpo: lo tapa el torso

    # La torre de la polea, a la izquierda; las pesas suben al abrir.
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
    # El cable pasa por delante del cuerpo: se dibuja antes que el torso.
    c.tubo([POLEA, mano], 0.7, pg.CONTORNO)

    def brazo_derecho():
        c.tubo([HOMBRO_D, codo], 4.0, pg.PIEL, pg.CONTORNO)
        c.tubo([codo, mano], 3.3, pg.PIEL, pg.CONTORNO)
        c.circulo(mano, 3.6, pg.PIEL, pg.CONTORNO)
        c.circulo(mano, 1.4, pg.COJIN)

    if adelante:
        brazo_derecho()
    # Piernas.
    for lado in (-1, 1):
        cad = (X + lado * 7, 100.0)
        rod = (X + lado * 8, 128.0)
        tob = (X + lado * 9, 154.0)
        c.tubo([cad, rod], 6.0, pg.PIEL, pg.CONTORNO)
        c.tubo([rod, tob], 4.6, pg.PIEL, pg.CONTORNO)
        c.tubo([tob, (tob[0] - lado * 1, tob[1] + 3)], 3.0, pg.PIEL, pg.CONTORNO)
    # Torso de espaldas: hombros anchos, cintura más angosta.
    c.poligono([(X - 18.5, 61), (X + 18.5, 61), (X + 13.5, 101), (X - 13.5, 101)], pg.CONTORNO)
    c.tubo([(X - 14, 64), (X + 14, 64)], 6.6, pg.PIEL, pg.CONTORNO)
    c.poligono([(X - 17, 62), (X + 17, 62), (X + 12, 100), (X - 12, 100)], pg.PIEL)
    c.tubo([(X - 14, 64), (X + 14, 64)], 5.3, pg.PIEL)
    c.tubo([(X, 87), (X, 70)], 0.5, pg.CONTORNO)  # la columna, para que se lea de espaldas
    # El deltoide posterior, el que trabaja.
    c.circulo((HOMBRO_D[0] + 1, HOMBRO_D[1] + 1), 5.6, pg.MUSCULO, pg.CONTORNO, 0.6)
    # La cabeza de espaldas: orejas a los lados, la nuca con pelo y el cuello por encima, sin
    # nada al centro que se lea como cara.
    c.tubo([(X, 57), (X, 46)], 4.0, pg.PIEL, pg.CONTORNO)
    for lado in (-1, 1):
        c.circulo((X + lado * 8.6, 41.5), 2.3, pg.PIEL, pg.CONTORNO, 0.8)
    c.circulo((X, 40), 9.0, (128, 128, 134), pg.CONTORNO)
    # Brazo izquierdo, relajado a un lado.
    c.tubo([HOMBRO_I, (X - 22, 84.0)], 3.8, pg.PIEL, pg.CONTORNO)
    c.tubo([(X - 22, 84.0), (X - 22, 104.0)], 3.2, pg.PIEL, pg.CONTORNO)
    c.circulo((X - 22, 106.0), 3.3, pg.PIEL, pg.CONTORNO)
    if not adelante:
        brazo_derecho()
        c.circulo((HOMBRO_D[0] + 1, HOMBRO_D[1] + 1), 5.6, pg.MUSCULO, pg.CONTORNO, 0.6)
    else:
        c.circulo(HOMBRO_D, 4.2, pg.PIEL)  # tapa el arranque del brazo, que va al frente
        c.circulo((HOMBRO_D[0] + 1, HOMBRO_D[1] + 1), 5.6, pg.MUSCULO, pg.CONTORNO, 0.6)
    return c.cuadro()


def main() -> None:
    cuadros, tiempos = pg.animar(cuadro, quieto_abajo=600, quieto_arriba=600, paso_ms=70)
    SALIDA.mkdir(parents=True, exist_ok=True)
    pg.guardar(cuadros, tiempos, SALIDA / ARCHIVO)
    print(f"Listo: {SALIDA / ARCHIVO}")
    if "--revision" in sys.argv:
        pg.hoja(cuadros, SALIDA / "posterior-polea-revision.png", 540)
        print(f"Revisión: {SALIDA / 'posterior-polea-revision.png'}")


if __name__ == "__main__":
    main()
