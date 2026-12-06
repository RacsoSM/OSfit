import re, subprocess
js = subprocess.run(["npx", "esbuild", "main.js", "--bundle", "--minify", "--format=iife"], capture_output=True, text=True, check=True).stdout
root = re.search(r":root \{.*?\n\}", open("/home/user/OSfit/docs/propuestas/banner-ranita.html").read(), re.S).group(0)
html = f'''<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Mascotas 3D — prototipo</title><style>{root}
* {{ box-sizing: border-box; }}
body {{ margin: 0; background: var(--fondo); color: var(--texto); font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; font-size: 16px; line-height: 1.45; }}
main {{ max-width: 560px; margin: 0 auto; padding: calc(16px + env(safe-area-inset-top)) 14px calc(48px + env(safe-area-inset-bottom)); }}
h1 {{ font-size: 24px; margin: 6px 0 4px; }} h2 {{ font-size: 19px; margin: 26px 0 4px; }}
.nota {{ color: var(--texto-tenue); font-size: 14px; margin: 0; }}
.fila {{ display: flex; gap: 6px; flex-wrap: wrap; justify-content: center; margin: 10px 0; }}
.fila button {{ background: var(--superficie-alta); color: var(--texto); border: 0; border-radius: 999px; padding: 8px 14px; font: inherit; font-weight: 700; font-size: 14px; }}
.fila button.activo {{ background: var(--primario); color: var(--sobre-primario); }}
#visor {{ width: 100%; height: 400px; display: block; border-radius: 18px; background: radial-gradient(circle at 50% 40%, #3a3a42, #1c1c1e 72%); touch-action: none; }}
label.girar {{ display: block; text-align: center; font-size: 13px; color: var(--texto-tenue); }}
.tel {{ width: 330px; max-width: 100%; margin: 12px auto; border: 3px solid #333; border-radius: 34px; background: #121212; overflow: hidden; position: relative; height: 560px; }}
.tel .top {{ padding: 22px 18px 8px; font-weight: 800; font-size: 20px; }}
.tel .ej {{ margin: 8px 14px; background: var(--superficie); border-radius: 14px; padding: 12px 14px; }}
.tel .ej b {{ display: block; font-size: 15px; }} .tel .ej small {{ color: var(--texto-tenue); }}
.tel .series {{ display: flex; gap: 6px; margin-top: 8px; }}
.tel .serie {{ flex: 1; background: var(--superficie-alta); border-radius: 8px; padding: 6px 0; text-align: center; font-size: 13px; }}
.tel .serie.ok {{ background: #1f3a28; color: #7be39a; }}
.tel #anotar {{ display: block; margin: 10px auto; background: var(--verde); color: #fff; border: 0; border-radius: 12px; padding: 10px 18px; font: inherit; font-weight: 800; }}
.tel #tira {{ position: absolute; left: 0; right: 0; bottom: 62px; width: 100%; height: 84px; }}
.tel .barra {{ position: absolute; left: 0; right: 0; bottom: 0; height: 62px; background: #1a1a1c; border-top: 1px solid #2a2a2c; display: flex; justify-content: space-around; align-items: center; color: var(--texto-tenue); font-size: 11px; }}
</style>
<main>
<h1>Mascotas en 3D (prototipo)</h1>
<p class="nota">Proporciones chibi con pelaje de verdad (capas de pelo), ojos con iris y córnea brillante, y plumas una por una. Gíralos con el dedo. Cambia de pose y fíjate en la transición: todo se mezcla suave, las orejas rebotan con resorte y la cola se mueve como onda.</p>
<div class="fila">
<button data-animal="perro">Perro</button><button data-animal="gato">Gato</button><button data-animal="perico">Perico</button><button data-animal="tigre">Tigre</button>
</div>
<canvas id="visor"></canvas>
<div class="fila">
<button data-pose="reposo">Reposo</button><button data-pose="camina">Camina</button><button data-pose="duerme">Duerme</button><button data-pose="festeja">Festeja</button><button data-pose="caricia">Caricia</button><button data-pose="grune" hidden>Gruñe</button>
</div>
<label class="girar"><input type="checkbox" id="girar"> Girar solo</label>
<h2>Acompañándote mientras entrenas</h2>
<p class="nota">Anda por la orilla de abajo: camina, se queda viendo, se duerme un rato. Cuando anotas una serie festeja; si la tocas, la acaricias.</p>
<div class="fila"><button data-compa="perro" class="activo">Perro</button><button data-compa="gato">Gato</button><button data-compa="perico">Perico</button><button data-compa="tigre">Tigre</button></div>
<div class="tel">
<div class="top">Mi rutina</div>
<div class="ej"><b>Jalón al pecho</b><small>4 × 12 · 8 barras</small><div class="series"><span class="serie ok">12</span><span class="serie">—</span><span class="serie">—</span><span class="serie">—</span></div></div>
<div class="ej"><b>Remo sentado en polea</b><small>4 × 10 · 7 barras</small><div class="series"><span class="serie">—</span><span class="serie">—</span><span class="serie">—</span><span class="serie">—</span></div></div>
<button id="anotar">Anotar serie</button>
<canvas id="tira"></canvas>
<div class="barra"><span>Rutina</span><span>Calendario</span><span>Arcade</span><span>Perfil</span></div>
</div>
</main>
<script>{js}</script></html>'''
open("/home/user/OSfit/docs/propuestas/mascotas-3d.html", "w").write(html)
print("ok", len(html) // 1024, "KB")
