"""Busca en el dataset de Gym visual las animaciones parecidas a un ejercicio nuevo.

Es el primer paso de `docs/generargifs.md` ("Procedimiento para un ejercicio sin GIF"): antes
de dibujar o editar nada, ver si el dataset ya trae ese ejercicio o uno muy parecido.

Baja el índice del dataset (fijo al mismo commit que la carga), se queda con las animaciones
cuyo nombre en inglés trae TODAS las palabras pedidas, baja sus GIF y arma una hoja con las
dos poses de cada una (cuadros 0 y 6), ampliadas y con su id, para elegir a ojo.

Uso, desde `functions/`:

    python3 -I scripts/gifsPropios/candidatos.py triceps extension dumbbell
    python3 -I scripts/gifsPropios/candidatos.py "one arm" overhead --max 12

Deja en `scripts/salida/candidatos/` (ignorada por git) los GIF y `hoja-<palabras>.png`, e
imprime la lista: id, nombre, equipo y músculo objetivo. Requiere Pillow.
"""
import io
import json
import sys
import urllib.request
from pathlib import Path

from PIL import Image, ImageDraw

# GEMELO: `DATASET` en `scripts/bancoEjercicios.mjs`.
BASE = "https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/7455efae41b330c265e7cd4b78dfa848e7ce5ebd/"
SALIDA = Path(__file__).resolve().parent.parent / "salida" / "candidatos"
LADO = 300


def bajar(ruta: str) -> bytes:
    with urllib.request.urlopen(BASE + ruta) as r:
        return r.read()


def indice() -> list[dict]:
    cache = SALIDA / "exercises.json"
    if not cache.exists():
        cache.write_bytes(bajar("data/exercises.json"))
    return json.loads(cache.read_text())


def main() -> None:
    args = sys.argv[1:]
    maximo = 16
    if "--max" in args:
        k = args.index("--max")
        maximo = int(args[k + 1])
        del args[k : k + 2]
    # Sin la "s" final: el dataset escribe a veces "tricep" y a veces "triceps".
    palabras = [a.lower()[:-1] if len(a) > 4 and a.lower().endswith("s") else a.lower() for a in args]
    if not palabras:
        sys.exit(__doc__)
    SALIDA.mkdir(parents=True, exist_ok=True)
    encontrados = [e for e in indice() if all(p in (e.get("name") or "").lower() for p in palabras)][:maximo]
    if not encontrados:
        sys.exit("Ninguna animación trae todas esas palabras. Prueba con menos o en otro orden.")

    hoja = Image.new("RGB", (2 * LADO + 20, len(encontrados) * (LADO + 30)), "white")
    dibujo = ImageDraw.Draw(hoja)
    for fila, e in enumerate(encontrados):
        archivo = SALIDA / Path(e["gif_url"]).name
        if not archivo.exists():
            archivo.write_bytes(bajar(e["gif_url"]))
        gif = Image.open(io.BytesIO(archivo.read_bytes()))
        y = fila * (LADO + 30)
        dibujo.text((4, y + 4), f'{e["id"]} · {e["name"]}', fill="black")
        for col, cuadro in enumerate((0, 6)):
            gif.seek(min(cuadro, gif.n_frames - 1))
            hoja.paste(gif.convert("RGB").resize((LADO, LADO), Image.LANCZOS), (col * (LADO + 20), y + 24))
        print(f'{e["id"]}  {e["name"]}  ·  {e.get("equipment", "")}  ·  {e.get("target", "")}')

    nombre = SALIDA / f'hoja-{"-".join(p.replace(" ", "_") for p in palabras)}.png'
    hoja.save(nombre)
    print(f"\nHoja: {nombre}")


if __name__ == "__main__":
    main()
