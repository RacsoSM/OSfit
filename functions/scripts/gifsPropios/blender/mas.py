"""Segunda tanda: hip thrust, patadas de gluteo, deltoide posterior y elevacion de rodillas."""
import math

import numpy as np

import muneco as m
from muneco import V, uni, perp, codo

UA, FA = 0.295, 0.265
TH, SH = 0.43, 0.42
CABLE = ("cable", (0.02, 0.02, 0.022), 0.7, 0.0)


def mezcla(a, b, t):
    return a + (b - a) * t


def dirn(grados):
    """En el plano de perfil: 0 = atras, 90 = abajo, 180 = al frente."""
    a = math.radians(grados)
    return V(-math.cos(a), 0, -math.sin(a))


def cuerpo_listo(c):
    ob = c.malla()
    ob.data.materials.append(m.material("piel"))


def torre(x, y, z_polea=None, pila_sube=0.0, alto=1.92, ancho=0.22, eje="x", placas=13):
    """Torre de placas. eje="x": postes separados a lo largo de Y; eje="y": a lo largo de X."""
    def p(lado, z, fondo=0.0):
        return (x + fondo, y + lado, z) if eje == "x" else (x + lado, y + fondo, z)

    for lado in (-ancho, ancho):
        m.tubo([p(lado, 0.04), p(lado, alto)], 0.033)
        m.caja(p(lado, 0.022), (0.09, 0.09, 0.044))
        m.barra(p(lado * 0.36, 0.06), p(lado * 0.36, alto), 0.009, m.CROMO)
    for z in (0.09, alto):
        m.tubo([p(-ancho, z), p(ancho, z)], 0.032)
    medidas = (0.085, 0.27, 0.041) if eje == "x" else (0.27, 0.085, 0.041)
    for i in range(placas):
        z = 0.20 + i * 0.045 + (pila_sube if i >= placas - 6 else 0.0)
        m.caja(p(0, z), medidas, bisel=0.006)
    m.barra(p(0, 0.20 + (placas - 1) * 0.045 + pila_sube), p(0, alto), 0.004, m.NEGRO)


def polea(pos, eje=(0, 1, 0)):
    a = np.array(pos, float)
    e = np.array(eje, float) * 0.02
    m.barra(a - e, a + e, 0.052, m.NEGRO)
    m.barra(a - e * 1.6, a + e * 1.6, 0.014, m.CROMO)


def tobillera(rodilla, tobillo):
    e = uni(tobillo - rodilla)
    m.barra(tobillo - e * 0.070, tobillo - e * 0.012, 0.043, m.NEGRO)
    return tobillo - e * 0.04


# ---------------------------------------------------------------- hip thrust

def hipthrust(t):
    c = m.Cuerpo({"gluteo0": 1.0, "gluteo2": 1.0, "isquio": 0.55, "isquio_medial": 0.55})
    th = math.radians(mezcla(45.0, 4.0, t))
    U = V(-math.cos(th), 0, math.sin(th))     # de la cadera a la cabeza
    F = V(math.sin(th), 0, math.cos(th))      # el frente mira arriba
    S = V(0.0, 0, 0.80)
    pelvis = S - U * 0.45
    pecho = pelvis + U * 0.25
    cuello = pecho + U * 0.25
    hombros = [S + V(0, s * 0.185, 0) - F * 0.006 for s in (1, -1)]
    m.torso(c, pelvis, pecho, cuello, F, hombros)
    m.cabeza(c, cuello, uni(U + F * 0.55), uni(F - U * 0.5))
    cojin = pelvis + F * 0.160 + U * 0.135
    for s, h in zip((1, -1), hombros):
        muneca = cojin + V(-0.055, s * 0.285, 0.02)
        cd = codo(h, muneca, UA, FA, V(-0.1, s * 1.0, -0.55))
        m.brazo(c, h, cd, muneca, V(0.3, -s * 0.3, 1), V(0, s, 0))
        m.mano(c, muneca, V(1, 0, -0.1), V(0.1, -s, -0.2), V(0, 0, 1), True)
        cadera = pelvis + V(0, s * 0.095, 0)
        tob = V(0.95, s * 0.17, 0.45)
        rod = codo(cadera, tob, TH, SH, V(0.1, s * 0.12, 1))
        m.pierna(c, cadera, rod, tob, V(0.6, 0, 0.8), V(0, s, 0))
        m.pie(c, tob, V(1, s * 0.12, 0.22), V(-0.22, 0, 1))
    cuerpo_listo(c)
    # cojin de la cadera y sus palancas
    m.barra(cojin + V(0, -0.24, 0), cojin + V(0, 0.24, 0), 0.068, m.NEGRO)
    for s in (1, -1):
        m.barra(cojin + V(0, s * 0.19, 0), cojin + V(0, s * 0.38, 0), 0.022, m.CROMO)
        m.barra(cojin + V(-0.10, s * 0.285, 0.02), cojin + V(0.03, s * 0.285, 0.02), 0.019, m.NEGRO)
        piv = V(1.22, s * 0.36, 0.50)
        m.tubo([tuple(piv), tuple(cojin + V(0, s * 0.36, 0))], 0.026)
        m.barra(piv + V(0, -0.04, 0), piv + V(0, 0.04, 0), 0.040, m.NEGRO)
        m.tubo([(1.22, s * 0.36, 0.04), tuple(piv)], 0.032)
    # base, plataforma de pies, asiento y respaldo
    for s in (1, -1):
        m.tubo([(-0.45, s * 0.30, 0.04), (1.30, s * 0.36, 0.04)], 0.035)
    for x in (-0.40, 0.25, 1.22):
        m.tubo([(x, -0.34, 0.04), (x, 0.34, 0.04)], 0.033)
    ang = math.radians(12)
    e = V(math.cos(ang), 0, math.sin(ang))
    m.caja((1.03, 0, 0.362), (0.34, 0.54, 0.04), ejes=(e, V(0, 0, 1)))
    m.tubo([(1.06, 0, 0.34), (1.10, 0, 0.04)], 0.035)
    m.caja((0.25, 0, 0.27), (0.22, 0.34, 0.07))
    m.tubo([(0.25, 0, 0.24), (0.25, 0, 0.05)], 0.035)
    a = math.radians(25)
    r = V(-math.cos(a), 0, math.sin(a))
    nr = V(math.sin(a), 0, math.cos(a))
    centro = S - nr * 0.165 + r * 0.01
    m.caja(tuple(centro), (0.30, 0.42, 0.075), ejes=(r, nr))
    m.tubo([tuple(centro - nr * 0.04), (-0.34, 0, 0.05)], 0.035)
    m.tubo([tuple(centro - nr * 0.04), (0.20, 0, 0.05)], 0.028)
    torre(0.05, -0.62, pila_sube=0.17 * t, alto=1.45, eje="y", placas=11)


# ---------------------------------------------------------------- patada agachado

def patada_agachado(t):
    c = m.Cuerpo({"gluteo2": 1.0, "isquio_t": 0.6, "isquio_medial_t": 0.6})
    th = math.radians(27)
    U = V(math.cos(th), 0, math.sin(th))
    F = V(math.sin(th), 0, -math.cos(th))
    pelvis = V(0.0, 0, 0.70)
    pecho = pelvis + U * 0.25
    cuello = pecho + U * 0.25
    hombros = [cuello - U * 0.055 + V(0, s * 0.19, 0) - F * 0.006 for s in (1, -1)]
    m.torso(c, pelvis, pecho, cuello, F, hombros)
    m.cabeza(c, cuello, uni(U + V(0, 0, 0.55)), uni(V(1, 0, -0.35)))
    agarre = V(0.74, 0, 0.80)
    for s, h in zip((1, -1), hombros):
        muneca = agarre + V(-0.07, s * 0.17, 0.0)
        cd = codo(h, muneca, UA, FA, V(-0.2, s * 0.6, -1))
        m.brazo(c, h, cd, muneca, V(0.3, -s * 0.2, 1), V(0, s, 0))
        m.mano(c, muneca, V(1, 0, -0.1), V(0.1, 0, -1), V(0, -s, 0), True)
    # pierna de apoyo (derecha)
    cadera = pelvis + V(0, -0.095, -0.01)
    tob = V(0.12, -0.11, 0.085)
    rod = codo(cadera, tob, TH, SH, V(1, -0.05, 0.1))
    m.pierna(c, cadera, rod, tob, V(1, 0, 0.2), V(0, -1, 0))
    m.pie(c, tob, V(1, -0.1, 0), V(0, 0, 1))
    # pierna que patea (izquierda)
    cadera = pelvis + V(0, 0.095, -0.01)
    am = mezcla(122.0, -6.0, t)
    ap = am - mezcla(92.0, 12.0, t)
    rod = cadera + dirn(am) * TH + V(0, 0.015, 0)
    tob = rod + dirn(ap) * SH
    frente = perp(dirn(am + 90), dirn(am))
    m.pierna(c, cadera, rod, tob, -frente if frente[0] < 0 and am > 60 else dirn(am + 90), V(0, 1, 0), "_t")
    planta = dirn(ap + 90)
    m.pie(c, tob, dirn(ap + 75), -dirn(ap))
    cuerpo_listo(c)
    amarre = tobillera(rod, tob)
    # torre con agarradera y polea baja
    X = 1.12
    torre(X, 0, pila_sube=0.16 * t, alto=1.55)
    for s in (1, -1):
        m.tubo([(X, s * 0.17, 0.80), tuple(agarre + V(0, s * 0.17, 0))], 0.017, m.CROMO)
        m.barra(agarre + V(-0.07, s * 0.17, 0), agarre + V(0.04, s * 0.17, 0), 0.020, m.NEGRO)
    p = V(X - 0.16, 0.12, 0.13)
    polea(p)
    m.tubo([(X, 0.05, 0.09), tuple(p)], 0.02)
    m.tubo([tuple(p + uni(amarre - p) * 0.05), tuple(amarre + V(0, 0.04, 0))], 0.006, CABLE)


# ---------------------------------------------------------------- patada en polea alta

def patada_alta(t):
    c = m.Cuerpo({"gluteo2": 1.0, "isquio_t": 0.6, "isquio_medial_t": 0.6})
    U = uni(V(0.07, 0, 1))
    F = perp(V(1, 0, 0), U)
    pelvis = V(0.0, 0, 0.925)
    pecho = pelvis + U * 0.25
    cuello = pecho + U * 0.25
    hombros = [cuello - U * 0.055 + V(0, s * 0.19, 0) - F * 0.006 for s in (1, -1)]
    m.torso(c, pelvis, pecho, cuello, F, hombros)
    m.cabeza(c, cuello, uni(U + V(0.05, 0, 0)), V(1, 0, -0.05))
    agarre = V(0.47, 0, 1.13)
    for s, h in zip((1, -1), hombros):
        muneca = agarre + V(-0.07, s * 0.21, 0)
        cd = codo(h, muneca, UA, FA, V(-0.3, s * 0.6, -1))
        m.brazo(c, h, cd, muneca, V(0.2, -s * 0.2, 1), V(0, s, 0))
        m.mano(c, muneca, V(1, 0, -0.1), V(0.1, 0, -1), V(0, -s, 0), True)
    cadera = pelvis + V(0, -0.095, -0.02)
    tob = V(0.02, -0.115, 0.085)
    rod = codo(cadera, tob, TH, SH, V(1, -0.05, 0))
    m.pierna(c, cadera, rod, tob, V(1, 0, 0), V(0, -1, 0))
    m.pie(c, tob, V(1, -0.12, 0), V(0, 0, 1))
    cadera = pelvis + V(0, 0.095, -0.02)
    am = mezcla(188.0, 87.0, t)
    ap = am - mezcla(14.0, 3.0, t)
    rod = cadera + dirn(am) * TH + V(0, 0.012, 0)
    tob = rod + dirn(ap) * SH + V(0, 0.006, 0)
    m.pierna(c, cadera, rod, tob, dirn(am + 90), V(0, 1, 0), "_t")
    m.pie(c, tob, dirn(ap + 90), -dirn(ap))
    cuerpo_listo(c)
    amarre = tobillera(rod, tob)
    X = 1.22
    torre(X, 0, pila_sube=0.18 * t, alto=2.05)
    for s in (1, -1):
        m.tubo([(X, s * 0.21, 1.13), tuple(agarre + V(0, s * 0.21, 0))], 0.017, m.CROMO)
        m.barra(agarre + V(-0.07, s * 0.21, 0), agarre + V(0.04, s * 0.21, 0), 0.020, m.NEGRO)
    p = V(X - 0.17, 0.12, 1.93)
    polea(p)
    m.tubo([(X, 0.08, 2.05), tuple(p)], 0.02)
    m.tubo([tuple(p + uni(amarre - p) * 0.05), tuple(amarre + V(0, 0.035, 0))], 0.006, CABLE)


# ---------------------------------------------------------------- deltoide posterior

def posterior(t):
    c = m.Cuerpo({"hombro_atras_t": 1.0, "hombro_t": 0.95, "infraespinoso0": 0.6})
    U = V(0, 0, 1)
    F = V(1, 0, 0)
    pelvis = V(0.0, 0, 0.945)
    pecho = pelvis + U * 0.25
    cuello = pecho + U * 0.25
    hombros = [cuello - U * 0.055 + V(0, s * 0.19, 0) - F * 0.008 for s in (1, -1)]
    m.torso(c, pelvis, pecho, cuello, F, hombros)
    m.cabeza(c, cuello, V(0, 0, 1), V(1, 0, 0))
    # brazo derecho (el que trabaja): gira en el plano horizontal
    h = hombros[1]
    phi = math.radians(mezcla(-138.0, -4.0, t))
    d = V(-math.sin(phi), -math.cos(phi), 0)
    muneca = h + d * 0.535 + V(0, 0, -0.015)
    cd = codo(h, muneca, UA, FA, V(1, -0.2, -0.25))
    m.brazo(c, h, cd, muneca, uni(V(0.2, 0, 0.9)), V(0, -1, 0), "_t")
    m.mano(c, muneca, d, V(0, 0, -1), V(math.cos(phi), -math.sin(phi), 0), True)
    # brazo izquierdo relajado
    h = hombros[0]
    muneca = V(0.03, 0.29, 0.86)
    cd = codo(h, muneca, UA, FA, V(-1, 0.6, 0))
    m.brazo(c, h, cd, muneca, V(1, 0, 0), V(0, 1, 0))
    m.mano(c, muneca, V(0.05, 0, -1), V(0, -1, 0), V(1, 0, 0), False)
    for s in (1, -1):
        cadera = pelvis + V(0, s * 0.095, -0.03)
        tob = V(0.0, s * 0.17, 0.085)
        rod = codo(cadera, tob, TH, SH, V(1, s * 0.05, 0))
        m.pierna(c, cadera, rod, tob, V(1, s * 0.08, 0), V(0, s, 0))
        m.pie(c, tob, V(1, s * 0.18, 0), V(0, 0, 1))
    cuerpo_listo(c)
    puno = hombros[1] + d * 0.615 + V(0, 0, -0.022)
    lado = V(math.cos(phi), -math.sin(phi), 0)
    m.barra(puno + V(0, 0, -0.055), puno + V(0, 0, 0.055), 0.016, m.NEGRO)
    Y = 1.02
    torre(0.0, Y, pila_sube=0.16 * t, eje="y")
    p = V(0.0, Y - 0.16, 1.40)
    polea(p, (1, 0, 0))
    m.tubo([(0.0, Y, 1.40), tuple(p)], 0.022)
    punta = puno + uni(p - puno) * 0.075
    for z in (0.05, -0.05):
        m.tubo([tuple(puno + V(0, 0, z)), tuple(punta)], 0.007, m.CROMO)
    m.tubo([tuple(punta), tuple(p + uni(punta - p) * 0.05)], 0.006, CABLE)


# ---------------------------------------------------------------- elevacion de rodillas

ABS = {"abdomen%d%d" % (h, s): 1.0 for h in (80, 57, 35, 12) for s in (0, 2)}


def rodillas(t):
    c = m.Cuerpo(dict(ABS, recto=0.9, oblicuo=0.7))
    inc = math.radians(mezcla(1.0, 8.0, t))
    pelvis = V(mezcla(-0.005, 0.035, t), 0, 1.02)
    S = V(-0.02, 0, 1.475)
    U = uni(S + V(0, 0, 0.05) - pelvis)
    F = perp(V(1, 0, 0), U)
    pecho = pelvis + U * 0.25
    cuello = pecho + U * 0.25
    hombros = [S + V(0, s * 0.19, 0) for s in (1, -1)]
    m.torso(c, pelvis, pecho, cuello, F, hombros)
    # lamina del recto abdominal bajo los bloques, para que todo el abdomen se lea en rojo
    for y in (0.036, -0.036):
        base = pelvis + (pecho - pelvis) * 0.50 + F * 0.064 + V(0, y, 0)
        c.elipse(base, pecho - pelvis, V(0, 1, 0), (0.160, 0.046, 0.030), "recto")
    m.cabeza(c, cuello, V(0.05, 0, 1), V(1, 0, -0.08))
    for s, h in zip((1, -1), hombros):
        cd = V(-0.035, s * 0.245, 1.19)
        muneca = V(0.23, s * 0.235, 1.195)
        m.brazo(c, h, cd, muneca, V(0.4, -s * 0.2, 1), V(0, s, 0))
        m.mano(c, muneca, V(1, 0, -0.05), V(0, -s, 0), V(0, 0, 1), True)
        cadera = pelvis + V(0, s * 0.095, -0.03)
        am = mezcla(94.0, 190.0, t)
        ap = am - mezcla(14.0, 100.0, t)
        rod = cadera + dirn(am) * TH
        tob = rod + dirn(ap) * SH
        m.pierna(c, cadera, rod, tob, dirn(am + 90), V(0, s, 0))
        m.pie(c, tob, dirn(ap + 70), -dirn(ap))
    cuerpo_listo(c)
    # silla: respaldo, apoyos de antebrazo, agarres y estructura
    m.caja((-0.185, 0, 1.28), (0.075, 0.27, 0.40))
    for s in (1, -1):
        y = s * 0.248
        m.caja((0.085, y, 1.122), (0.27, 0.115, 0.058))
        m.barra((0.29, y - s * 0.015, 1.11), (0.29, y - s * 0.015, 1.285), 0.019, m.NEGRO)
        m.tubo([(-0.28, y, 1.075), (0.20, y, 1.075), (0.29, y - s * 0.015, 1.11)], 0.028)
        m.tubo([(-0.28, y, 0.04), (-0.28, y, 1.72)], 0.038)
        m.tubo([(-0.28, y, 0.72), (-0.05, y, 1.06)], 0.026)
        m.tubo([(-0.45, s * 0.36, 0.04), (0.42, s * 0.36, 0.04)], 0.037)
        for x in (-0.45, 0.42):
            m.caja((x, s * 0.36, 0.022), (0.09, 0.08, 0.044))
    for z in (1.72, 1.40, 1.16, 0.42):
        m.tubo([(-0.28, -0.248, z), (-0.28, 0.248, z)], 0.030)
    m.tubo([(-0.28, -0.36, 0.04), (-0.28, 0.36, 0.04)], 0.037)


# ---------------------------------------------------------------- silla romana (torre de fondos y dominadas)

CAFE = ("cafe", (0.27, 0.10, 0.045), 0.55, 0.0)
AMARILLO = ("amarillo", (0.80, 0.62, 0.02), 0.5, 0.0)


def silla_maquina(dz=0.12):
    """Torre de fondos/dominadas con silla romana, como la foto del entrenador: dos postes unidos arriba,
    respaldo cafe, dos cojines para los antebrazos con agarres de punta amarilla, agarres de dominada arriba
    y dos escalones redondos para subir."""
    m.caja((-0.140, 0, 1.28 + dz), (0.075, 0.27, 0.40), CAFE)
    m.tubo([(-0.18, 0, 1.00 + dz), (-0.28, 0, 1.00 + dz)], 0.026)
    for s in (1, -1):
        y = s * 0.248
        # cojin del antebrazo y su agarre
        m.caja((0.085, y, 1.122 + dz), (0.27, 0.115, 0.058), CAFE)
        m.barra((0.29, y - s * 0.015, 1.11 + dz), (0.29, y - s * 0.015, 1.285 + dz), 0.019, m.NEGRO)
        m.barra((0.29, y - s * 0.015, 1.285 + dz), (0.29, y - s * 0.015, 1.318 + dz), 0.020, AMARILLO)
        m.barra((0.29, y - s * 0.015, 1.077 + dz), (0.29, y - s * 0.015, 1.11 + dz), 0.020, AMARILLO)
        m.tubo([(-0.28, y, 1.075 + dz), (0.20, y, 1.075 + dz), (0.29, y - s * 0.015, 1.11 + dz)], 0.028)
        # poste, riostra al respaldo y diagonal delantera hasta la base
        m.tubo([(-0.28, y, 0.04), (-0.28, y, 2.02)], 0.038)
        m.tubo([(-0.28, y, 0.72 + dz), (-0.05, y, 1.06 + dz)], 0.026)
        m.tubo([(0.20, y, 1.075 + dz), (0.42, s * 0.36, 0.04)], 0.030)
        m.tubo([(-0.45, s * 0.36, 0.04), (0.42, s * 0.36, 0.04)], 0.037)
        for x in (-0.45, 0.42):
            m.caja((x, s * 0.36, 0.022), (0.09, 0.08, 0.044))
        # agarres de dominada arriba, con puntas amarillas
        m.tubo([(-0.28, y, 1.96), (-0.20, y, 2.02)], 0.030)
        m.barra((-0.22, y, 2.02), (0.10, y * 1.30, 2.06), 0.021, m.NEGRO)
        m.barra((0.10, y * 1.30, 2.06), (0.14, y * 1.32, 2.065), 0.022, AMARILLO)
        # escalon redondo para subir
        m.tubo([(-0.28, y, 0.30), (0.0, y, 0.30)], 0.024)
        m.barra((0.04, y, 0.30), (0.04, y, 0.33), 0.085, m.NEGRO)
    for z in (2.02, 1.50 + dz, 0.42):
        m.tubo([(-0.28, -0.248, z), (-0.28, 0.248, z)], 0.030)
    m.tubo([(-0.28, -0.36, 0.04), (-0.28, 0.36, 0.04)], 0.037)


def silla(t, modo, dz=0.12):
    c = m.Cuerpo(dict(ABS, recto=0.9, oblicuo=0.7))
    inc = math.radians(mezcla(1.0, 8.0, t))
    pelvis = V(mezcla(-0.005, 0.035, t), 0, 1.02 + dz)
    S = V(-0.02, 0, 1.475 + dz)
    U = uni(S + V(0, 0, 0.05) - pelvis)
    F = perp(V(1, 0, 0), U)
    pecho = pelvis + U * 0.25
    cuello = pecho + U * 0.25
    hombros = [S + V(0, s * 0.19, 0) for s in (1, -1)]
    m.torso(c, pelvis, pecho, cuello, F, hombros)
    for y in (0.036, -0.036):
        base = pelvis + (pecho - pelvis) * 0.50 + F * 0.064 + V(0, y, 0)
        c.elipse(base, pecho - pelvis, V(0, 1, 0), (0.160, 0.046, 0.030), "recto")
    m.cabeza(c, cuello, V(0.05, 0, 1), V(1, 0, -0.08))
    for s, h in zip((1, -1), hombros):
        cd = V(-0.035, s * 0.245, 1.19 + dz)
        muneca = V(0.23, s * 0.235, 1.195 + dz)
        m.brazo(c, h, cd, muneca, V(0.4, -s * 0.2, 1), V(0, s, 0))
        m.mano(c, muneca, V(1, 0, -0.05), V(0, -s, 0), V(0, 0, 1), True)
        cadera = pelvis + V(0, s * 0.095, -0.03)
        if modo == "piernas":
            am = mezcla(94.0, 176.0, t)
            ap = am
        else:
            am = mezcla(94.0, 190.0, t)
            ap = am - mezcla(14.0, 100.0, t)
        rod = cadera + dirn(am) * TH
        tob = rod + dirn(ap) * SH
        m.pierna(c, cadera, rod, tob, dirn(am + 90), V(0, s, 0))
        m.pie(c, tob, dirn(ap + 70), -dirn(ap))
    cuerpo_listo(c)
    silla_maquina(dz)


def silla_piernas(t):
    silla(t, "piernas")


def silla_rodillas(t):
    silla(t, "rodillas")


# ---------------------------------------------------------------- extension de pierna unilateral

def extension(t):
    """Sentado en la maquina de cuadriceps; trabaja la pierna izquierda (+Y), la derecha descansa."""
    c = m.Cuerpo({"cuadriceps_t": 1.0, "vasto_fuera_t": 1.0, "vasto_medial_t": 1.0})
    inc = math.radians(9)
    U = V(-math.sin(inc), 0, math.cos(inc))
    F = V(math.cos(inc), 0, math.sin(inc))
    pelvis = V(0.0, 0, 0.495)
    pecho = pelvis + U * 0.25
    cuello = pecho + U * 0.25
    hombros = [cuello - U * 0.055 + V(0, s * 0.19, 0) - F * 0.008 for s in (1, -1)]
    m.torso(c, pelvis, pecho, cuello, F, hombros)
    m.cabeza(c, cuello, uni(U + V(0.12, 0, 0)), V(1, 0, 0.02))
    for s, h in zip((1, -1), hombros):
        muneca = V(0.215, s * 0.275, 0.70)
        cd = codo(h, muneca, UA, FA, V(-0.7, s * 0.7, -0.8))
        m.brazo(c, h, cd, muneca, V(0.5, -s * 0.2, 0.5), V(0, s, 0))
        m.mano(c, muneca, V(0.05, 0, -1), V(1, 0, 0), V(0, -s, 0), True)
    # pierna que descansa (derecha): rodilla a 90 grados, pie en el piso
    cadera = pelvis + V(0, -0.095, 0)
    rod = cadera + dirn(182) * TH
    tob = rod + dirn(88) * SH
    m.pierna(c, cadera, rod, tob, dirn(272), V(0, -1, 0))
    m.pie(c, tob, dirn(178), -dirn(88))
    # pierna que trabaja (izquierda)
    cadera = pelvis + V(0, 0.095, 0)
    rod = cadera + dirn(182) * TH
    ap = mezcla(94.0, 176.0, t)
    tob = rod + dirn(ap) * SH
    m.pierna(c, cadera, rod, tob, dirn(272), V(0, 1, 0), "_t")
    m.pie(c, tob, dirn(ap + 90), -dirn(ap))
    cuerpo_listo(c)

    # --- maquina
    m.caja((0.15, 0, 0.368), (0.50, 0.40, 0.075))
    esp = pelvis + U * 0.30 - F * 0.158
    m.caja(tuple(esp), (0.075, 0.34, 0.60), ejes=(F, U))
    m.tubo([(0.10, 0, 0.33), (0.10, 0, 0.04)], 0.038)
    m.tubo([tuple(esp - F * 0.07 - U * 0.28), tuple(esp - F * 0.07 + U * 0.33)], 0.030)
    for s in (1, -1):
        m.tubo([(-0.58, s * 0.30, 0.04), (0.72, s * 0.30, 0.04)], 0.036)
        # agarres a los lados del asiento
        m.tubo([(-0.16, s * 0.27, 0.46), (0.22, s * 0.27, 0.62), (0.22, s * 0.27, 0.76)], 0.022)
        m.barra((0.22, s * 0.27, 0.64), (0.22, s * 0.27, 0.77), 0.026, m.NEGRO)
        m.tubo([(-0.16, s * 0.27, 0.46), (-0.16, s * 0.27, 0.04)], 0.030)
    for x in (-0.58, 0.10, 0.72):
        m.tubo([(x, -0.30, 0.04), (x, 0.30, 0.04)], 0.034)
    for x in (-0.58, 0.72):
        for s in (1, -1):
            m.caja((x, s * 0.30, 0.022), (0.09, 0.08, 0.044))
    # palanca del lado de la pierna que trabaja: pivote junto a la rodilla, corre a lo largo de la espinilla
    y = 0.218
    piv = V(rod[0], y, rod[2])
    d = dirn(ap)
    frente = dirn(ap + 90)
    pad = piv + d * 0.35 + frente * 0.085
    m.barra(piv + V(0, -0.045, 0), piv + V(0, 0.04, 0), 0.040, m.NEGRO)
    m.tubo([tuple(piv), tuple(pad)], 0.021)
    m.barra(tuple(pad + V(0, -0.215, 0)), tuple(pad), 0.049, m.NEGRO)
    cola = piv - d * 0.19 + V(0, 0, 0.0)
    m.tubo([tuple(piv), tuple(cola)], 0.021)
    m.tubo([(0.10 + 0.0, y, 0.04), (rod[0], y, rod[2] - 0.04)], 0.028)
    torre(-0.58, 0, pila_sube=0.17 * t, alto=1.45)


EJERCICIOS = {
    "extension": extension, "hipthrust": hipthrust, "agachado": patada_agachado, "alta": patada_alta,
    "posterior": posterior, "rodillas": rodillas, "silla-piernas": silla_piernas, "silla-rodillas": silla_rodillas,
}
CAM = {
    "extension": dict(mira=(0.10, 0, 0.72), azimut=62, elevacion=11, ancho=1.95),
    "hipthrust": dict(mira=(0.36, -0.05, 0.62), azimut=68, elevacion=13, ancho=2.20),
    "agachado": dict(mira=(0.24, 0, 0.74), azimut=104, elevacion=9, ancho=2.34),
    "alta": dict(mira=(0.55, 0, 1.03), azimut=101, elevacion=8, ancho=2.45),
    "posterior": dict(mira=(0.0, 0.25, 0.99), azimut=166, elevacion=9, ancho=2.30),
    "rodillas": dict(mira=(0.08, 0, 0.92), azimut=46, elevacion=11, ancho=2.12),
    "silla-piernas": dict(mira=(0.22, 0, 1.04), azimut=46, elevacion=11, ancho=2.50),
    "silla-rodillas": dict(mira=(0.10, 0, 1.04), azimut=46, elevacion=11, ancho=2.45),
}
