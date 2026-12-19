"""Genera los GIF propios hechos en Blender en `scripts/salida/propios/`.

Uso, desde `functions/`:  python3 -I scripts/gifsPropios/blender/generar.py [ejercicio ...]

Necesita Blender 5.3 (variable BLENDER si no está en la ruta de Windows de siempre) y Pillow.
"""
import math
import os
import shutil
import subprocess
import sys
import tempfile

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
from armar import animar  # noqa: E402

BLENDER = os.environ.get("BLENDER", r"C:\Program Files\Blender Foundation\Blender 5.3\blender.exe")
SALIDA = os.path.join(AQUI, "..", "..", "salida", "propios")
# nombre en ejercicios.py -> id del banco
IDS = {
    "lagartijas": "lagartijas-rodillas",
    "press": "press-pecho-maquina-prono",
    "trapecio": "encogimientos-polea",
    "posterior": "posterior-polea-unilateral",
    "hipthrust": "hip-thrust-maquina",
    "rodillas": "elevacion-rodillas-maquina",
    "extension": "extension-cuadriceps-unilateral",
    "silla-piernas": "elevacion-piernas-silla-romana",
    "silla-rodillas": "elevacion-rodillas-silla-romana",
}
# 10 cuadros con arranque y frenado suaves; armar.py hace el regreso
RECORRIDO = ",".join("%.4f" % ((1 - math.cos(math.pi * i / 9)) / 2) for i in range(10))


def main():
    os.makedirs(SALIDA, exist_ok=True)
    for nombre in sys.argv[1:] or IDS:
        with tempfile.TemporaryDirectory() as cuadros:
            subprocess.run([BLENDER, "--background", "--factory-startup", "--python-exit-code", "1",
                            "--python", os.path.join(AQUI, "ejercicios.py"), "--",
                            nombre, cuadros, RECORRIDO, "540", "32"], check=True, stdout=subprocess.DEVNULL)
            animar(cuadros, nombre, cuadros)
            destino = os.path.join(SALIDA, IDS[nombre] + ".gif")
            shutil.copyfile(os.path.join(cuadros, nombre + ".gif"), destino)
            print("listo", destino)


if __name__ == "__main__":
    main()
