"""Muneco anatomico propio para las animaciones de ejercicios.

No usa huesos: cada cuadro se vuelve a construir a partir de las posiciones de las
articulaciones. Los musculos son elipsoides pegados a cada segmento, unidos con un
remallado por voxeles; el color se pinta por vertice segun el musculo mas cercano.

Ejes: Z arriba, la persona mira hacia +X, su izquierda es +Y.
"""
import math

import bmesh
import bpy
import numpy as np
from mathutils import Vector

GRIS = np.array((0.50, 0.50, 0.51))
ROJO = np.array((0.52, 0.035, 0.022))
SHORT = np.array((0.028, 0.028, 0.031))
PELO = np.array((0.075, 0.068, 0.064))
OJO = np.array((0.035, 0.03, 0.03))


def V(*a):
    return np.array(a, dtype=float)


def uni(v):
    n = np.linalg.norm(v)
    return v / n if n > 1e-9 else v


def perp(v, eje):
    """Parte de v perpendicular a eje, unitaria."""
    return uni(v - eje * float(np.dot(v, eje)))


def codo(a, c, l1, l2, polo):
    """Articulacion intermedia de dos segmentos que va de a a c, doblada hacia polo."""
    d = c - a
    n = float(np.linalg.norm(d))
    n = min(n, (l1 + l2) * 0.999)
    e = uni(d)
    x = (l1 * l1 - l2 * l2 + n * n) / (2 * n)
    h = math.sqrt(max(l1 * l1 - x * x, 0.0))
    return a + e * x + perp(polo, e) * h


# ---------------------------------------------------------------- primitivas

def _icoesfera():
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1.0)
    bm.verts.ensure_lookup_table()
    v = np.array([p.co[:] for p in bm.verts])
    f = [[p.index for p in c.verts] for c in bm.faces]
    bm.free()
    return v, f


ICO_V, ICO_F = None, None


class Cuerpo:
    def __init__(self, activos):
        self.activos = activos  # nombre de musculo -> intensidad del rojo (0..1)
        self.partes = []        # (centro, ejes 3x3, radios, musculo, zona)
        self.shorts = []        # (origen, eje, desde, hasta, radio): cortes rectos del short

    def elipse(self, centro, largo, lado, radios, musculo="base", zona="piel"):
        """radios = (a lo largo de `largo`, hacia `lado`, en la tercera direccion)."""
        a = uni(largo)
        b = perp(lado, a)
        c = np.cross(a, b)
        self.partes.append((np.array(centro, float), np.column_stack([a, b, c]),
                            np.array(radios, float), musculo, zona))

    def bola(self, centro, r, musculo="base", zona="piel"):
        self.elipse(centro, V(0, 0, 1), V(1, 0, 0), (r, r, r), musculo, zona)

    def tubo(self, a, b, r1, r2, musculo="base", zona="piel", pasos=None):
        largo = float(np.linalg.norm(b - a))
        n = pasos or max(2, int(largo / (min(r1, r2) * 0.45)) + 1)
        for i in range(n + 1):
            t = i / n
            self.bola(a + (b - a) * t, r1 + (r2 - r1) * t, musculo, zona)

    # -- construccion de la malla ------------------------------------------
    def malla(self, voxel=0.0055):
        global ICO_V, ICO_F
        if ICO_V is None:
            ICO_V, ICO_F = _icoesfera()
        verts, caras, base = [], [], 0
        for c, R, r, _, _ in self.partes:
            verts.append((ICO_V * r) @ R.T + c)
            caras.extend([[i + base for i in f] for f in ICO_F])
            base += len(ICO_V)
        me = bpy.data.meshes.new("cuerpo")
        me.from_pydata(np.vstack(verts).tolist(), [], caras)
        ob = bpy.data.objects.new("cuerpo", me)
        bpy.context.collection.objects.link(ob)
        rem = ob.modifiers.new("r", "REMESH")
        rem.mode = "VOXEL"
        rem.voxel_size = voxel
        sm = ob.modifiers.new("s", "SMOOTH")
        sm.factor = 0.5
        sm.iterations = 6
        dg = bpy.context.evaluated_depsgraph_get()
        nueva = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
        ob.modifiers.clear()
        ob.data = nueva
        self._pintar(nueva)
        for p in nueva.polygons:
            p.use_smooth = True
        return ob

    def _pintar(self, me):
        n = len(me.vertices)
        co = np.empty(n * 3)
        me.vertices.foreach_get("co", co)
        co = co.reshape(n, 3)
        nombres = sorted({(p[3], p[4]) for p in self.partes})
        indice = {k: i for i, k in enumerate(nombres)}
        dist = np.full((len(nombres), n), 9.0)
        for c, R, r, m, z in self.partes:
            cerca = np.where(np.all(np.abs(co - c) < r.max() + 0.03, axis=1))[0]
            if not len(cerca):
                continue
            q = (co[cerca] - c) @ R
            k0 = np.linalg.norm(q / r, axis=1)
            k1 = np.linalg.norm(q / (r * r), axis=1) + 1e-9
            d = k0 * (k0 - 1.0) / k1
            k = indice[(m, z)]
            dist[k, cerca] = np.minimum(dist[k, cerca], d)
        orden = np.argsort(dist, axis=0)
        uno, dos = orden[0], orden[1]
        todos = np.arange(n)
        d1, d2 = dist[uno, todos], dist[dos, todos]
        col = np.zeros((len(nombres), 3))
        es_musculo = np.zeros(len(nombres), bool)
        for i, (m, z) in enumerate(nombres):
            base = {"piel": GRIS, "short": GRIS, "pelo": PELO, "ojo": OJO}[z]
            k = self.activos.get(m, 0.0) if z in ("piel", "short") else 0.0
            col[i] = base * (1 - k) + ROJO * k
            es_musculo[i] = z in ("piel", "short")
        color = col[uno].copy()
        brazos = ("mano", "dedo", "pulgar", "antebrazo", "biceps", "triceps", "hombro")
        puede = np.array([not m.startswith(brazos) for m, _ in nombres])[uno]
        # Los gluteos e isquios que trabajan se ven en rojo por encima del short.
        libre = np.array([not (m.startswith(("gluteo", "isquio")) and m in self.activos) for m, _ in nombres])[uno]
        for o, eje, desde, hasta, radio in self.shorts:
            h = (co - o) @ eje
            lejos = np.linalg.norm(co - o - np.outer(h, eje), axis=1)
            color[puede & libre & (h > desde) & (h < hasta) & (lejos < radio)] = SHORT
        # Fibras: rayas finas a lo largo de cada musculo.
        ang = np.zeros(n)
        mejor = np.full(n, 9.0)
        for c, R, r, m, z in self.partes:
            if m == "base" or z != "piel":
                continue
            cerca = np.where((uno == indice[(m, z)]) & np.all(np.abs(co - c) < r.max() + 0.03, axis=1))[0]
            if not len(cerca):
                continue
            q = (co[cerca] - c) @ R
            d = np.linalg.norm(q / r, axis=1)
            gana = d < mejor[cerca]
            mejor[cerca[gana]] = d[gana]
            ang[cerca[gana]] = (q[gana, 1] + 0.25 * q[gana, 0]) if r[2] < r[1] * 1.15 else q[gana, 2]
        fibra = np.maximum(np.sin(ang * 2 * math.pi / 0.017), 0) ** 3 * (mejor < 9.0)
        color *= (1 - 0.13 * fibra)[:, None]
        # Surcos entre musculos: lineas suaves que dan el aspecto anatomico.
        surco = np.exp(-(((d2 - d1) / 0.0046) ** 2)) * (es_musculo[uno] & es_musculo[dos])
        color *= (1 - 0.50 * surco)[:, None]
        capa = me.color_attributes.new("col", "FLOAT_COLOR", "POINT")
        capa.data.foreach_set("color", np.column_stack([color, np.ones(n)]).astype(np.float32).ravel())


# ---------------------------------------------------------------- anatomia

def torso(c, pelvis, pecho, cuello, F, hombros):
    """pelvis -> pecho (base del esternon) -> cuello; F = frente; hombros = [izq, der]."""
    U1 = uni(pecho - pelvis)
    U = uni(cuello - pecho)
    F1 = perp(F, U1)
    F2 = perp(F, U)
    L = np.cross(U, F2)
    L1 = np.cross(U1, F1)
    wl = float(np.linalg.norm(cuello - pecho))

    def p(h, f, l):  # h: fraccion pecho->cuello, f: al frente, l: a la izquierda
        return pecho + U * (h * wl) + F2 * f + L * l

    def q(h, f, l):  # h: fraccion pelvis->pecho
        return pelvis + (pecho - pelvis) * h + F1 * f + L1 * l

    c.shorts.append((pelvis, U1, -0.13, 0.085, 0.185))
    # nucleo
    c.elipse(p(0.35, 0.0, 0), U, L, (0.17, 0.135, 0.095))
    c.tubo(q(0.15, -0.005, 0), q(1.0, -0.005, 0), 0.088, 0.092)
    c.elipse(q(0.02, -0.008, 0), U1, L1, (0.105, 0.135, 0.098), "base", "short")
    c.tubo(q(0.20, -0.004, 0), q(-0.02, -0.006, 0), 0.096, 0.102, "base", "short")
    for s in (1, -1):
        # pectoral
        c.elipse(p(0.52, 0.072, s * 0.072), L * s - U * 0.22, U, (0.100, 0.070, 0.030), "pecho")
        c.elipse(p(0.73, 0.062, s * 0.095), L * s + U * 0.12, U, (0.092, 0.038, 0.034), "pecho")
        # abdomen en bloques
        for h, an in ((0.80, 0.036), (0.57, 0.035), (0.35, 0.033), (0.12, 0.030)):
            c.elipse(q(h, 0.069, s * an), L1, U1, (0.038, 0.034, 0.018), "abdomen%d%d" % (int(h * 100), s + 1))
        c.elipse(q(0.55, 0.030, s * 0.087), U1 + L1 * s * 0.35, L1, (0.125, 0.034, 0.048), "oblicuo")
        # serrato
        for k, h in enumerate((0.02, 0.17, 0.32)):
            c.elipse(p(h, 0.035 - 0.012 * k, s * 0.118), L * s + F2 * 0.7 - U * 0.5, U, (0.048, 0.015, 0.02), "serrato%d" % k)
        # dorsal
        c.elipse(p(0.08, -0.050, s * 0.090), U + L * s * 0.55, L, (0.185, 0.060, 0.042), "dorsal")
        # trapecio superior y medio
        a, b = p(1.22, -0.032, s * 0.028), p(0.90, -0.030, s * 0.155)
        c.elipse((a + b) / 2, b - a, F2, (float(np.linalg.norm(b - a)) * 0.62, 0.040, 0.036), "trapecio")
        a, b = p(0.93, -0.085, s * 0.125), p(0.30, -0.092, s * 0.010)
        c.elipse((a + b) / 2, b - a, L, (float(np.linalg.norm(b - a)) * 0.60, 0.050, 0.030), "trapecio")
        c.elipse(p(0.86, -0.066, s * 0.040), U, L, (0.100, 0.050, 0.028), "trapecio")
        # infraespinoso / redondos
        c.elipse(p(0.50, -0.083, s * 0.103), L * s + U * 0.45, U, (0.072, 0.044, 0.028), "infraespinoso%d" % (s + 1))
        # lumbares
        c.elipse(q(0.55, -0.072, s * 0.033), U1, L1, (0.155, 0.034, 0.033), "lumbar")
        # gluteo
        c.elipse(q(-0.08, -0.058, s * 0.064), U1 + L1 * s * 0.3, L1, (0.098, 0.078, 0.070), "gluteo%d" % (s + 1), "short")
        # clavicula
        c.tubo(p(0.90, 0.070, s * 0.018), p(0.93, 0.025, s * 0.155), 0.015, 0.018)
    # cuello
    top = cuello + U * 0.10 + F2 * 0.012
    c.tubo(p(0.90, -0.008, 0), top, 0.062, 0.050, "cuello")
    for s in (1, -1):
        a, b = p(0.97, 0.045, s * 0.015), top + L * s * 0.045 - F2 * 0.01
        c.elipse((a + b) / 2, b - a, L, (float(np.linalg.norm(b - a)) * 0.58, 0.019, 0.019), "esterno%d" % (s + 1))


def cabeza(c, cuello, arriba, F):
    U = uni(arriba)
    F = perp(F, U)
    L = np.cross(U, F)
    o = cuello + U * 0.155 + F * 0.018

    def p(f, l, h):
        return o + F * f + L * l + U * h

    c.elipse(p(-0.008, 0, 0.022), U, F, (0.095, 0.100, 0.080), "craneo")
    c.elipse(p(0.028, 0, -0.035), U, F, (0.072, 0.066, 0.059), "cara")
    c.elipse(p(0.066, 0, -0.078), F, L, (0.030, 0.034, 0.024), "menton")
    c.elipse(p(0.094, 0, -0.012), U - F * 0.45, L, (0.030, 0.014, 0.016), "nariz")
    c.elipse(p(0.083, 0, -0.052), L, U, (0.022, 0.006, 0.008), "boca", "pelo")
    for s in (1, -1):
        c.elipse(p(0.084, s * 0.030, 0.008), L, U, (0.011, 0.0065, 0.007), "ojo", "ojo")
        c.elipse(p(0.085, s * 0.031, 0.027), L, U, (0.022, 0.006, 0.010), "ceja", "pelo")
        c.elipse(p(-0.004, s * 0.077, -0.010), U, F, (0.026, 0.015, 0.010), "oreja")
    # pelo corto
    c.elipse(p(-0.022, 0, 0.046), U, F, (0.079, 0.099, 0.079), "pelo", "pelo")
    c.elipse(p(-0.042, 0, 0.018), U, F, (0.074, 0.064, 0.072), "pelo", "pelo")


def brazo(c, hombro, codo_, muneca, frente, fuera, sufijo=""):
    """frente = hacia donde mira el biceps; fuera = lado contrario al cuerpo."""
    a = uni(codo_ - hombro)
    l1 = float(np.linalg.norm(codo_ - hombro))
    f = perp(frente, a)
    o = perp(perp(fuera, a), f)

    def p(t, df, dl):
        return hombro + a * (t * l1) + f * df + o * dl

    c.tubo(p(0.0, 0, 0), p(1.0, 0, 0), 0.046, 0.033)
    # deltoides
    c.elipse(p(0.14, 0.000, 0.022), a, f, (0.092, 0.046, 0.046), "hombro" + sufijo)
    c.elipse(p(0.10, 0.032, 0.006), a, o, (0.080, 0.036, 0.031), "hombro_frente")
    c.elipse(p(0.10, -0.032, 0.006), a, o, (0.076, 0.036, 0.031), "hombro_atras" + sufijo)
    c.elipse(p(0.55, 0.026, -0.002), a, o, (0.112, 0.037, 0.033), "biceps")
    c.elipse(p(0.48, -0.030, 0.010), a, o, (0.122, 0.033, 0.032), "triceps")
    c.elipse(p(0.64, -0.024, -0.016), a, o, (0.104, 0.028, 0.028), "triceps_medio")
    b = uni(muneca - codo_)
    l2 = float(np.linalg.norm(muneca - codo_))
    f2 = perp(frente, b)
    o2 = perp(perp(fuera, b), f2)

    def q(t, df, dl):
        return codo_ + b * (t * l2) + f2 * df + o2 * dl

    c.bola(q(0, -0.004, 0), 0.036)
    c.tubo(q(0.0, 0, 0), q(1.0, 0, 0), 0.034, 0.0215)
    c.elipse(q(0.24, 0.006, 0.017), b, f2, (0.092, 0.031, 0.027), "antebrazo_fuera")
    c.elipse(q(0.28, 0.014, -0.012), b, f2, (0.098, 0.029, 0.027), "antebrazo_frente")
    c.elipse(q(0.30, -0.015, -0.002), b, f2, (0.102, 0.028, 0.026), "antebrazo_atras")


def mano(c, muneca, dedos, palma, pulgar, agarre):
    """dedos = hacia donde salen los nudillos; palma = hacia donde mira la palma;
    agarre=True cierra los dedos sobre una barra."""
    d = uni(dedos)
    n = perp(palma, d)
    t = perp(perp(pulgar, d), n)
    c.elipse(muneca + d * 0.047, d, t, (0.052, 0.042, 0.019), "mano")
    c.elipse(muneca + d * 0.035 + t * 0.026 + n * 0.008, d, t, (0.035, 0.017, 0.015), "mano")
    for i, k in enumerate((1.5, 0.5, -0.5, -1.5)):
        base = muneca + d * 0.090 + t * (k * 0.020)
        if agarre:
            m = base + d * 0.020 + n * 0.022
            fin = m - d * 0.022 + n * 0.022
        else:
            m = base + d * 0.040
            fin = m + d * 0.032 + n * 0.004
        c.tubo(base, m, 0.0112, 0.0102, "dedo%d" % i)
        c.tubo(m, fin, 0.0102, 0.0088, "dedo%d" % i)
    base = muneca + d * 0.035 + t * 0.040
    if agarre:
        m = base + d * 0.030 + n * 0.028 + t * 0.004
        fin = m + d * 0.012 + n * 0.022 - t * 0.022
    else:
        m = base + d * 0.030 + t * 0.028
        fin = m + d * 0.030 + t * 0.010
    c.tubo(base, m, 0.015, 0.012, "pulgar")
    c.tubo(m, fin, 0.012, 0.0095, "pulgar")


def pierna(c, cadera, rodilla, tobillo, frente, fuera, sufijo=""):
    a = uni(rodilla - cadera)
    l1 = float(np.linalg.norm(rodilla - cadera))
    f = perp(frente, a)
    o = perp(perp(fuera, a), f)

    def p(t, df, dl):
        return cadera + a * (t * l1) + f * df + o * dl

    c.shorts.append((cadera, a, -0.09, 0.165, 0.125))
    c.tubo(p(0.0, 0, 0), p(1.0, 0, 0), 0.084, 0.050)
    c.tubo(p(-0.02, 0, 0.004), p(0.34, 0.004, 0.002), 0.086, 0.073, "base", "short")
    c.elipse(p(0.55, 0.043, 0.008), a, o, (0.190, 0.047, 0.040), "cuadriceps" + sufijo)
    c.elipse(p(0.56, 0.016, 0.047), a, f, (0.180, 0.044, 0.033), "vasto_fuera" + sufijo)
    c.elipse(p(0.77, 0.030, -0.036), a, f, (0.090, 0.040, 0.033), "vasto_medial" + sufijo)
    c.elipse(p(0.42, -0.002, -0.052), a, f, (0.160, 0.044, 0.032), "aductor")
    c.elipse(p(0.55, -0.046, 0.022), a, o, (0.170, 0.038, 0.035), "isquio" + sufijo)
    c.elipse(p(0.58, -0.042, -0.026), a, o, (0.165, 0.036, 0.033), "isquio_medial" + sufijo)
    b = uni(tobillo - rodilla)
    l2 = float(np.linalg.norm(tobillo - rodilla))
    f2 = perp(frente, b)
    o2 = perp(perp(fuera, b), f2)

    def q(t, df, dl):
        return rodilla + b * (t * l2) + f2 * df + o2 * dl

    c.bola(q(0.0, 0.006, 0), 0.047)
    c.elipse(q(0.0, 0.040, 0), b, o2, (0.034, 0.027, 0.020), "rotula")
    c.tubo(q(0.0, 0, 0), q(1.0, 0, 0), 0.048, 0.030)
    c.elipse(q(0.30, -0.034, -0.022), b, o2, (0.108, 0.036, 0.037), "gemelo_medial")
    c.elipse(q(0.28, -0.034, 0.024), b, o2, (0.100, 0.034, 0.035), "gemelo_fuera")
    c.elipse(q(0.35, 0.020, 0.020), b, f2, (0.150, 0.025, 0.022), "tibial")


def pie(c, tobillo, punta, arriba):
    """punta = direccion de los dedos; arriba = empeine."""
    d = uni(punta)
    u = perp(arriba, d)
    l = np.cross(u, d)
    c.bola(tobillo, 0.033)
    c.elipse(tobillo - d * 0.018 - u * 0.038, d, l, (0.045, 0.035, 0.033), "pie")
    c.elipse(tobillo + d * 0.055 - u * 0.043, d, l, (0.085, 0.043, 0.027), "pie")
    for i in range(5):
        base = tobillo + d * (0.125 - 0.004 * i) - u * 0.055 + l * (0.030 - 0.015 * i)
        c.tubo(base, base + d * 0.036, 0.011, 0.0085, "dedopie%d" % i)


# ---------------------------------------------------------------- escena

def material(nombre, color=None, rough=0.55, metal=0.0):
    m = bpy.data.materials.get(nombre)
    if m:
        return m
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if color is None:
        a = nt.nodes.new("ShaderNodeAttribute")
        a.attribute_name = "col"
        ao = nt.nodes.new("ShaderNodeAmbientOcclusion")
        ao.inputs["Distance"].default_value = 0.035
        mz = nt.nodes.new("ShaderNodeMix")
        mz.data_type = "RGBA"
        mz.blend_type = "MULTIPLY"
        mz.inputs["Factor"].default_value = 0.65
        nt.links.new(a.outputs["Color"], mz.inputs[6])
        nt.links.new(ao.outputs["Color"], mz.inputs[7])
        nt.links.new(mz.outputs[2], b.inputs["Base Color"])
    else:
        b.inputs["Base Color"].default_value = (*color, 1)
    return m


BLANCO = ("blanco", (0.66, 0.67, 0.68), 0.35, 0.25)
NEGRO = ("negro", (0.018, 0.018, 0.02), 0.6, 0.0)
CROMO = ("cromo", (0.30, 0.31, 0.33), 0.25, 0.8)


def _objeto(nombre, bm, mat, bisel=0.0):
    me = bpy.data.meshes.new(nombre)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(nombre, me)
    bpy.context.collection.objects.link(ob)
    me.materials.append(material(*mat))
    if bisel:
        md = ob.modifiers.new("b", "BEVEL")
        md.width = bisel
        md.segments = 3
    for p in me.polygons:
        p.use_smooth = True
    me.set_sharp_from_angle(angle=math.radians(40))
    return ob


def barra(a, b, r, mat=BLANCO):
    a, b = Vector(a), Vector(b)
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=20, radius1=r, radius2=r, depth=(b - a).length)
    ob = _objeto("barra", bm, mat)
    ob.location = (a + b) / 2
    ob.rotation_mode = "QUATERNION"
    ob.rotation_quaternion = (b - a).to_track_quat("Z", "Y")
    return ob


def tubo(puntos, r, mat=BLANCO):
    """Tubo doblado que pasa por los puntos, con las esquinas redondeadas."""
    pts = [np.array(p, float) for p in puntos]
    for i in range(len(pts) - 1):
        barra(pts[i], pts[i + 1], r, mat)
    for p in pts:
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=3, radius=r)
        _objeto("union", bm, mat).location = p


def caja(centro, medidas, mat=NEGRO, ejes=None, bisel=0.02):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=medidas, verts=bm.verts)
    ob = _objeto("caja", bm, mat, bisel)
    ob.location = centro
    if ejes is not None:
        x, z = uni(ejes[0]), None
        z = perp(ejes[1], x)
        y = np.cross(z, x)
        from mathutils import Matrix
        ob.rotation_mode = "QUATERNION"
        ob.rotation_quaternion = Matrix(np.column_stack([x, y, z]).tolist()).to_quaternion()
    return ob


def limpiar():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def estudio(mira, azimut, elevacion, ancho, res=540, muestras=40):
    """azimut 0 = camara de frente a la persona; 90 = desde su izquierda (+Y)."""
    sc = bpy.context.scene
    cam = bpy.data.cameras.new("c")
    cam.lens = 110
    dist = ancho * 110 / 36
    az, el = math.radians(azimut), math.radians(elevacion)
    d = Vector((math.cos(el) * math.cos(az), math.cos(el) * math.sin(az), math.sin(el)))
    co = bpy.data.objects.new("c", cam)
    sc.collection.objects.link(co)
    co.location = Vector(mira) + d * dist
    co.rotation_euler = (-d).to_track_quat("-Z", "Y").to_euler()
    sc.camera = co
    w = bpy.data.worlds.new("w")
    sc.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (1, 1, 1, 1)
    bg.inputs["Strength"].default_value = 0.66
    for az2, el2, f in ((azimut - 48, 38, 2.4), (azimut + 70, 22, 0.35), (azimut + 170, 45, 1.3)):
        luz = bpy.data.lights.new("s", "SUN")
        luz.energy = f
        luz.angle = math.radians(25)
        o = bpy.data.objects.new("s", luz)
        sc.collection.objects.link(o)
        a, e = math.radians(az2), math.radians(el2)
        v = Vector((math.cos(e) * math.cos(a), math.cos(e) * math.sin(a), math.sin(e)))
        o.rotation_euler = (-v).to_track_quat("-Z", "Y").to_euler()
    sc.render.engine = "CYCLES"
    sc.cycles.samples = muestras
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 4
    sc.render.resolution_x = sc.render.resolution_y = res
    sc.render.film_transparent = True
    sc.view_settings.view_transform = "Standard"
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"


def renderizar(ruta):
    bpy.context.scene.render.filepath = ruta
    bpy.ops.render.render(write_still=True)
