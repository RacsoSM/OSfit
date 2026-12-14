"""Los tres ejercicios de prueba. Cada funcion arma la escena en el punto t (0 a 1) del recorrido.

Uso: blender --background --python ejercicios.py -- <ejercicio> <carpeta> <t1,t2,...> [res] [muestras]
"""
import math
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import muneco as m
from muneco import V, uni, perp, codo

UA, FA = 0.295, 0.265   # brazo, antebrazo
TH, SH = 0.43, 0.42     # muslo, pierna


def mezcla(a, b, t):
    return a + (b - a) * t


# ---------------------------------------------------------------- lagartijas

def lagartijas(t):
    """t=0 brazos estirados (arriba), t=1 pecho abajo."""
    c = m.Cuerpo({"pecho": 1.0, "triceps": 0.8, "triceps_medio": 0.8, "hombro_frente": 0.75})
    th = math.radians(mezcla(37.0, 10.5, t))
    U = V(math.cos(th), 0, math.sin(th))       # de rodillas a cabeza
    F = V(math.sin(th), 0, -math.cos(th))      # el frente mira al piso
    rod = V(0.0, 0, 0.055)
    pelvis = rod + U * TH + F * -0.012
    pecho = pelvis + U * 0.25
    cuello = pecho + U * 0.25
    hombros = [cuello - U * 0.045 + V(0, s * 0.185, 0) - F * 0.004 for s in (1, -1)]
    m.torso(c, pelvis, pecho, cuello, F, hombros)
    m.cabeza(c, cuello, uni(U + V(0, 0, 0.30)), uni(F + U * 0.45))
    xm = 0.0 + math.cos(math.radians(37.0)) * (TH + 0.455) + 0.085
    for s, h in zip((1, -1), hombros):
        muneca = V(xm, s * 0.285, 0.048)
        polo = V(-0.75, s * 0.75, 0.25)
        cd = codo(h, muneca, UA, FA, polo)
        frente = uni(V(1.0, -s * 0.15, 0.1))
        m.brazo(c, h, cd, muneca, frente, V(0, s, 0))
        m.mano(c, muneca, V(1, s * 0.08, -0.14), V(0, 0, -1), V(0, -s, 0), False)
        cadera = pelvis - U * 0.01 + V(0, s * 0.092, 0)
        r = V(0.0, s * 0.11, 0.055)
        g = math.radians(27)
        tob = r + V(-math.cos(g), -s * 0.04, math.sin(g)) * SH
        m.pierna(c, cadera, r, tob, F, V(0, s, 0))
        m.pie(c, tob, V(-0.93, 0, -0.36), V(-0.3, 0, 0.95))
    ob = c.malla()
    ob.data.materials.append(m.material("piel"))
    # colchoneta bajo las rodillas
    m.caja((-0.08, 0, -0.012), (0.46, 0.56, 0.024), ("colchoneta", (0.10, 0.10, 0.11), 0.8, 0.0))


CAM = {
    "lagartijas": dict(mira=(0.34, 0, 0.25), azimut=-56, elevacion=16, ancho=1.50),
}


# ---------------------------------------------------------------- press en maquina

def press(t):
    """t=0 manos junto al pecho, t=1 brazos estirados. Agarre prono: barras transversales, palmas abajo."""
    c = m.Cuerpo({"pecho": 1.0, "triceps": 0.8, "triceps_medio": 0.8, "hombro_frente": 0.75})
    inc = math.radians(9)
    U = V(-math.sin(inc), 0, math.cos(inc))
    F = V(math.cos(inc), 0, math.sin(inc))
    pelvis = V(0.0, 0, 0.575)
    pecho = pelvis + U * 0.25
    cuello = pecho + U * 0.25
    hombros = [cuello - U * 0.055 + V(0, s * 0.19, 0) - F * 0.008 for s in (1, -1)]
    m.torso(c, pelvis, pecho, cuello, F, hombros)
    m.cabeza(c, cuello, uni(U + V(0.16, 0, 0)), V(1, 0, 0.02))
    PIV = V(0.30, 0, 1.80)
    h0, h1 = V(0.150, 0, 0.935), V(0.475, 0, 0.965)
    r0, r1 = h0 - PIV, h1 - PIV
    a0, a1 = math.atan2(r0[0], -r0[2]), math.atan2(r1[0], -r1[2])
    ang = mezcla(a0, a1, t)
    rad = mezcla(np.linalg.norm(r0), np.linalg.norm(r1), t)
    agarre = PIV + V(math.sin(ang), 0, -math.cos(ang)) * rad
    for s, h in zip((1, -1), hombros):
        barra_c = agarre + V(0, s * mezcla(0.335, 0.235, t), 0)
        muneca = barra_c + V(-0.072, 0, 0.026)
        polo = V(-0.25, s * 1.0, -0.42)
        cd = codo(h, muneca, UA, FA, polo)
        frente = uni(mezcla(V(0.25, -s * 0.9, 0.3), V(0.1, -s * 0.5, 0.85), t))
        m.brazo(c, h, cd, muneca, frente, V(0, s, 0))
        m.mano(c, muneca, V(1, 0, -0.22), V(0.15, 0, -1), V(0, -s, 0), True)
        cadera = pelvis + V(0.0, s * 0.095, -0.01)
        tob = V(0.50, s * 0.21, 0.092)
        rod = codo(cadera, tob, TH, SH, V(0.55, s * 0.22, 1.0))
        m.pierna(c, cadera, rod, tob, V(0.5, s * 0.1, 0.9), V(0, s, 0))
        m.pie(c, tob, V(1, s * 0.22, 0), V(0, 0, 1))
    ob = c.malla()
    ob.data.materials.append(m.material("piel"))

    # --- maquina
    # asiento y respaldo
    m.caja((0.045, 0, 0.452), (0.34, 0.33, 0.065))
    esp = pelvis + U * 0.29 - F * 0.158
    m.caja(tuple(esp), (0.075, 0.27, 0.58), ejes=(F, U))
    m.tubo([(0.02, 0, 0.42), (0.02, 0, 0.07)], 0.033)
    m.tubo([tuple(esp - F * 0.07 - U * 0.25), (-0.27, 0, 0.42), (0.02, 0, 0.36)], 0.028)
    # base
    m.tubo([(-0.52, 0, 0.045), (0.24, 0, 0.045)], 0.036)
    for x in (0.24, -0.34):
        m.tubo([(x, -0.34, 0.045), (x, 0.34, 0.045)], 0.034)
        for y in (-0.34, 0.34):
            m.caja((x, y, 0.025), (0.085, 0.07, 0.05))
    # torre trasera con la pila de placas
    for y in (-0.27, 0.27):
        m.tubo([(-0.56, y, 0.04), (-0.56, y, 1.82), (-0.47, y, 1.87), (-0.34, y, 1.87)], 0.033)
        m.caja((-0.56, y, 0.022), (0.09, 0.08, 0.044))
        m.barra((-0.56, y * 0.33, 0.06), (-0.56, y * 0.33, 1.84), 0.009, m.CROMO)
    m.tubo([(-0.56, -0.27, 1.82), (-0.56, 0.27, 1.82)], 0.03)
    m.tubo([(-0.56, -0.27, 0.10), (-0.56, 0.27, 0.10)], 0.03)
    sube = 0.19 * t
    for i in range(12):
        z = 0.20 + i * 0.043 + (sube if i >= 6 else 0.0)
        m.caja((-0.555, 0, z), (0.085, 0.31, 0.039), bisel=0.006)
    m.barra((-0.555, 0, 0.20 + 11 * 0.043 + sube), (-0.555, 0, 1.84), 0.004, m.NEGRO)
    m.caja((-0.55, 0, 1.90), (0.10, 0.62, 0.075), m.BLANCO)
    # brazos de palanca desde arriba
    for s in (1, -1):
        m.tubo([(-0.54, s * 0.27, 1.82), (-0.06, s * 0.52, 1.83), (PIV[0], s * 0.55, PIV[2])], 0.027)
        m.barra((PIV[0], s * 0.51, PIV[2]), (PIV[0], s * 0.61, PIV[2]), 0.042, m.NEGRO)
        y_int = mezcla(0.335, 0.235, t)
        fuera = agarre + V(0, s * (y_int + 0.135), 0)
        m.tubo([(PIV[0], s * 0.58, PIV[2]), tuple(fuera + V(0.035, 0, 0.11)), tuple(fuera)], 0.022)
        dentro = agarre + V(0, s * (y_int - 0.075), 0)
        m.barra(tuple(fuera), tuple(dentro), 0.0165, m.CROMO)
        m.barra(tuple(agarre + V(0, s * (y_int + 0.085), 0)), tuple(dentro), 0.021, m.NEGRO)


CAM["press"] = dict(mira=(0.0, 0, 0.94), azimut=52, elevacion=10, ancho=2.34)


# ---------------------------------------------------------------- trapecio en polea

def trapecio(t):
    """Encogimiento en polea baja con cuerda, palmas enfrentadas. t=0 abajo, t=1 hombros arriba."""
    c = m.Cuerpo({"trapecio": 1.0})
    U = uni(V(0.035, 0, 1))
    F = perp(V(1, 0, 0), U)
    pelvis = V(0.0, 0, 0.945)
    pecho = pelvis + U * 0.25
    cuello = pecho + U * 0.25
    sube = 0.095 * t
    hombros = [cuello - U * 0.06 + V(-0.012 * t, s * (0.195 - 0.012 * t), sube) for s in (1, -1)]
    m.torso(c, pelvis, pecho, cuello, F, hombros)
    # el trapecio se abulta al subir los hombros
    for s in (1, -1):
        a = cuello + V(-0.035, s * 0.030, 0.055)
        b = hombros[0 if s == 1 else 1] + V(-0.015, -s * 0.040, 0.030)
        c.elipse((a + b) / 2, b - a, V(1, 0, 0), (float(np.linalg.norm(b - a)) * 0.60, 0.042, 0.022 + 0.022 * t), "trapecio")
    m.cabeza(c, cuello, V(0.04, 0, 1), V(1, 0, 0))
    manos = []
    for s, h in zip((1, -1), hombros):
        muneca = V(0.215, s * 0.105, 0.885 + sube)
        cd = codo(h, muneca, UA, FA, V(-1, s * 0.6, 0))
        m.brazo(c, h, cd, muneca, V(1, -s * 0.2, 0), V(0, s, 0))
        # agarre neutro: la palma mira a la otra mano
        m.mano(c, muneca, V(0.30, -s * 0.03, -1), V(0, -s, 0), V(1, 0, 0.3), True)
        manos.append(muneca + V(0.022, -s * 0.028, -0.082))
        cadera = pelvis + V(0.0, s * 0.095, -0.03)
        tob = V(0.0, s * 0.16, 0.085)
        rod = codo(cadera, tob, TH, SH, V(1, s * 0.05, 0))
        m.pierna(c, cadera, rod, tob, V(1, s * 0.08, 0), V(0, s, 0))
        m.pie(c, tob, V(1, s * 0.16, 0), V(0, 0, 1))
    ob = c.malla()
    ob.data.materials.append(m.material("piel"))

    # --- polea baja con cuerda
    X = 0.92
    polea = V(X - 0.17, 0, 0.17)
    nudo = V(0.33, 0, 0.66 + sube)
    cuerda = ("cuerda", (0.045, 0.045, 0.05), 0.9, 0.0)
    for s, p in zip((1, -1), manos):
        arriba = p + V(-0.005, 0, 0.075)
        abajo = p + V(0.012, 0, -0.045)
        m.tubo([tuple(arriba), tuple(abajo), tuple(nudo + V(0, s * 0.012, 0))], 0.0145, cuerda)
        m.barra(tuple(arriba), tuple(arriba + V(0, 0, 0.028)), 0.024, m.NEGRO)
    m.caja(tuple(nudo), (0.05, 0.055, 0.045), m.CROMO, bisel=0.012)
    m.barra(tuple(nudo), tuple(polea + uni(nudo - polea) * 0.04), 0.005, m.NEGRO)
    m.barra(tuple(polea + V(0, -0.02, 0)), tuple(polea + V(0, 0.02, 0)), 0.055, m.NEGRO)
    for y in (-0.24, 0.24):
        m.tubo([(X, y, 0.04), (X, y, 1.92)], 0.035)
        m.caja((X, y, 0.022), (0.10, 0.09, 0.044))
        m.tubo([(X - 0.30, y, 0.04), (X + 0.14, y, 0.04)], 0.033)
        m.barra((X, y * 0.36, 0.06), (X, y * 0.36, 1.90), 0.009, m.CROMO)
    for z in (0.09, 1.92):
        m.tubo([(X, -0.24, z), (X, 0.24, z)], 0.033)
    m.tubo([(X - 0.30, -0.24, 0.04), (X - 0.30, 0.24, 0.04)], 0.033)
    m.tubo([(polea[0], 0, 0.04), tuple(polea + V(0, 0, -0.05))], 0.025)
    for i in range(13):
        z = 0.20 + i * 0.045 + (sube * 1.6 if i >= 7 else 0.0)
        m.caja((X, 0, z), (0.085, 0.29, 0.041), bisel=0.006)
    m.barra((X, 0, 0.74 + sube * 1.6), (X, 0, 1.90), 0.004, m.NEGRO)


CAM["trapecio"] = dict(mira=(0.34, 0, 0.97), azimut=116, elevacion=9, ancho=2.20)

EJERCICIOS = {"lagartijas": lagartijas, "press": press, "trapecio": trapecio}
import mas  # noqa: E402  (la segunda tanda)
EJERCICIOS.update(mas.EJERCICIOS)
CAM.update(mas.CAM)


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:]
    nombre, carpeta, ts = args[0], args[1], [float(x) for x in args[2].split(",")]
    res = int(args[3]) if len(args) > 3 else 540
    muestras = int(args[4]) if len(args) > 4 else 40
    for i, t in enumerate(ts):
        m.limpiar()
        EJERCICIOS[nombre](t)
        m.estudio(res=res, muestras=muestras, **CAM[nombre])
        m.renderizar(os.path.join(carpeta, "%s_%02d.png" % (nombre, i)))
        print("LISTO", nombre, i, flush=True)
