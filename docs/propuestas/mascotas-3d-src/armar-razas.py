import re, subprocess
js = subprocess.run(["npx", "esbuild", "razas-main.js", "--bundle", "--minify", "--format=iife"], capture_output=True, text=True, check=True).stdout
root = re.search(r":root \{.*?\n\}", open("/home/user/OSfit/docs/propuestas/banner-ranita.html").read(), re.S).group(0)
html = f'''<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Mascotas de peluche — razas</title><style>{root}
* {{ box-sizing: border-box; }}
body {{ margin: 0; background: var(--fondo); color: var(--texto); font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; font-size: 16px; line-height: 1.45; }}
main {{ max-width: 560px; margin: 0 auto; padding: calc(16px + env(safe-area-inset-top)) 14px calc(48px + env(safe-area-inset-bottom)); }}
h1 {{ font-size: 24px; margin: 6px 0 4px; }}
.nota {{ color: var(--texto-tenue); font-size: 14px; margin: 0; min-height: 42px; }}
.fila {{ display: flex; gap: 6px; flex-wrap: wrap; justify-content: center; margin: 10px 0; }}
.fila button {{ background: var(--superficie-alta); color: var(--texto); border: 0; border-radius: 999px; padding: 8px 14px; font: inherit; font-weight: 700; font-size: 14px; }}
.fila button.activo {{ background: var(--primario); color: var(--sobre-primario); }}
#visor {{ width: 100%; height: 420px; display: block; border-radius: 18px; background: radial-gradient(circle at 50% 40%, #3a3a42, #1c1c1e 72%); touch-action: none; }}
label.girar {{ display: block; text-align: center; font-size: 13px; color: var(--texto-tenue); }}
</style>
<main>
<h1>Mascotas de peluche: razas</h1>
<p class="nota" style="min-height:0;margin-bottom:6px">3 perros y 3 gatos en estilo peluche. Gíralos con el dedo y prueba las poses.</p>
<div class="fila"><button data-raza="todos">Todos</button></div>
<div class="fila"><button data-raza="pug">🐶 Pug</button><button data-raza="golden">🐶 Golden</button><button data-raza="doberman">🐶 Doberman</button></div>
<div class="fila"><button data-raza="naranja">🐱 Naranja</button><button data-raza="siames">🐱 Siamés</button><button data-raza="negro">🐱 Negro</button></div>
<p class="nota" id="nota"></p>
<canvas id="visor"></canvas>
<div class="fila"><button data-pose="reposo">Reposo</button><button data-pose="camina">Camina</button><button data-pose="duerme">Duerme</button><button data-pose="festeja">Festeja</button><button data-pose="caricia">Caricia</button></div>
<div class="fila"><button id="cerca">Ver la cara de cerca</button></div>
<label class="girar"><input type="checkbox" id="girar"> Girar solo</label>
</main>
<script>{js}</script></html>'''
open("/home/user/OSfit/docs/propuestas/mascotas-razas-3d.html", "w").write(html)
print("ok", len(html) // 1024, "KB")
