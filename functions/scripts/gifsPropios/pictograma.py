"""Estilo "pictograma": figura y máquina dibujadas desde cero, para los ejercicios sin nada
parecido en el dataset de Gym visual (entrenador, 2026-12-02: "usa otro estilo que sea más
fácil para ti de dibujar [...] lo usaremos para estos [ejercicios] donde no hay alguna
referencia parecida").

La figura es un esqueleto de perfil: se dan unos pocos puntos por pose (hombro, cadera, tobillo,
mano) y las rodillas y codos salen solos (`codo`, cinemática inversa de dos huesos), así las
poses intermedias se calculan y la animación es fluida, no un fundido entre dos dibujos.

Estilo (ver `docs/generargifs.md`, "Estilo pictograma"): fondo blanco, cuerpo gris claro con
contorno oscuro, el músculo que trabaja en rojo, la máquina en gris metálico con cojines negros.
Todo se dibuja a ×4 y se reduce, para que las orillas queden suaves.
"""
from __future__ import annotations

import math
from typing import Callable

import numpy as np
from PIL import Image, ImageDraw

LADO = 180
ESCALA = 4

PIEL = (214, 214, 218)       # el cuerpo
PIEL_LEJOS = (178, 178, 184)  # brazo y pierna del lado de atrás
CONTORNO = (52, 52, 58)
MUSCULO = (214, 72, 62)      # el que trabaja
METAL = (196, 198, 204)
METAL_OSCURO = (140, 142, 150)
COJIN = (38, 38, 42)
PESAS = (92, 94, 100)

Punto = tuple[float, float]


def codo(a: Punto, b: Punto, largo1: float, largo2: float, hacia: int) -> Punto:
    """La articulación entre `a` y `b` (rodilla, codo) con huesos de `largo1` y `largo2`.

    `hacia` = +1 o −1 elige de qué lado se dobla. Si no alcanza, el miembro queda estirado.
    """
    ax, ay = a
    dx, dy = b[0] - ax, b[1] - ay
    d = min(math.hypot(dx, dy), largo1 + largo2 - 1e-6)
    d = max(d, abs(largo1 - largo2) + 1e-6)
    base = math.atan2(dy, dx)
    angulo = math.acos((largo1**2 + d**2 - largo2**2) / (2 * largo1 * d))
    t = base + hacia * angulo
    return ax + largo1 * math.cos(t), ay + largo1 * math.sin(t)


def mezcla(p: Punto, q: Punto, t: float) -> Punto:
    return p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t


def suave(t: float) -> float:
    """Arranca y frena despacio, como un movimiento de verdad."""
    return t * t * (3 - 2 * t)


class Lienzo:
    """Un cuadro de 180×180 dibujado a ×4. Las coordenadas son siempre las de 180."""

    def __init__(self) -> None:
        self.im = Image.new("RGB", (LADO * ESCALA, LADO * ESCALA), "white")
        self.d = ImageDraw.Draw(self.im)

    def _p(self, p: Punto) -> tuple[float, float]:
        return p[0] * ESCALA, p[1] * ESCALA

    def circulo(self, c: Punto, r: float, color, borde=None, grueso: float = 1.0) -> None:
        x, y = self._p(c); r *= ESCALA
        if borde is not None:
            g = grueso * ESCALA
            self.d.ellipse([x - r - g, y - r - g, x + r + g, y + r + g], fill=borde)
        self.d.ellipse([x - r, y - r, x + r, y + r], fill=color)

    def tubo(self, puntos: list[Punto], r: float, color, borde=None, grueso: float = 1.0) -> None:
        """Una línea gruesa de puntas redondas por `puntos` (un miembro, una barra)."""
        capas = [(r + grueso, borde), (r, color)] if borde is not None else [(r, color)]
        for radio, c in capas:
            pts = [self._p(p) for p in puntos]
            self.d.line(pts, fill=c, width=max(1, round(2 * radio * ESCALA)), joint="curve")
            for x, y in pts:
                rr = radio * ESCALA
                self.d.ellipse([x - rr, y - rr, x + rr, y + rr], fill=c)

    def poligono(self, puntos: list[Punto], color, borde=None) -> None:
        self.d.polygon([self._p(p) for p in puntos], fill=color, outline=borde, width=ESCALA if borde else 0)

    def caja(self, centro: Punto, largo: float, ancho: float, angulo: float, color, borde=None) -> None:
        """Un rectángulo girado `angulo` grados (un cojín, una placa)."""
        c, s = math.cos(math.radians(angulo)), math.sin(math.radians(angulo))
        esquinas = [(dx * largo / 2, dy * ancho / 2) for dx, dy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        self.poligono([(centro[0] + x * c - y * s, centro[1] + x * s + y * c) for x, y in esquinas], color, borde)

    def cuadro(self) -> Image.Image:
        return self.im.resize((LADO, LADO), Image.LANCZOS)


def animar(dibujar: Callable[[float], Image.Image], pasos: int = 9,
           quieto_abajo: int = 500, quieto_arriba: int = 700, paso_ms: int = 70) -> tuple[list[Image.Image], list[int]]:
    """De la pose 0 (t=0) a la 1 y de regreso, con `pasos` cuadros intermedios en cada sentido."""
    ida = [dibujar(suave(n / (pasos + 1))) for n in range(1, pasos + 1)]
    a, b = dibujar(0.0), dibujar(1.0)
    cuadros = [a, *ida, b, *reversed(ida)]
    tiempos = [quieto_abajo, *[paso_ms] * pasos, quieto_arriba, *[paso_ms] * pasos]
    return cuadros, tiempos


def guardar(cuadros: list[Image.Image], tiempos: list[int], ruta) -> None:
    cuadros[0].save(ruta, save_all=True, append_images=cuadros[1:], duration=tiempos, loop=0, disposal=2)


def hoja(cuadros: list[Image.Image], ruta, lado: int = 360) -> None:
    """Las dos poses extremas ampliadas, una junto a otra, para revisar."""
    medio = len(cuadros) // 2
    h = Image.new("RGB", (2 * lado + 20, lado), "white")
    for i, c in enumerate((cuadros[0], cuadros[medio])):
        h.paste(c.resize((lado, lado), Image.LANCZOS), (i * (lado + 20), 0))
    h.save(ruta)
