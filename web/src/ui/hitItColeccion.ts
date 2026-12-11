/**
 * La colección de Hit It (entrenador, 2026-12-11): desde la portada se abre una pantalla con dos
 * pestañas. "Cuchillos": todos los cuchillos en orden, los ganados a color y los demás en negro; con un
 * toque en la imagen se equipa o se quita. "Jefes": un mundo por página (se pasa con los botones, con
 * los puntos o deslizando), con sus jefes y el cuchillo de cada uno, en los colores del mundo.
 */
import { ASPECTOS, cuchilloDelJefe } from "../aspectosArcade";
import { BANCOS_JEFES } from "../hitItJefes";
import { svgCuchillo } from "../hitItCuchillos";
import { BLANCOS, FONDOS } from "./hitItEscena";

export interface DatosColeccion { aspectos: string[]; jefes: string[]; puesto: string | null }

type Pestana = "cuchillos" | "jefes";

const nombreDeCuchillo = (id: string): string => ASPECTOS.find((a) => a.id === id)?.nombre ?? "Cuchillo";
const escapar = (s: string): string => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** Un cuchillo tocable: a color si lo tiene (con marco si está puesto) y en negro si no. */
export function htmlCuchilloColeccion(id: string | null, tiene: boolean, puesto: boolean, nombre: string): string {
  const clave = id ?? "azul";
  const cls = `hc-cuchillo${tiene ? "" : " oculto"}${puesto ? " puesto" : ""}`;
  const dentro = `<span class="hc-cuchillo-img">${svgCuchillo(clave)}</span>`;
  if (!tiene) return `<div class="${cls}" aria-label="Cuchillo bloqueado">${dentro}</div>`;
  return `<button type="button" class="${cls}" data-hc="equipar" data-id="${id ?? ""}" aria-pressed="${puesto}" aria-label="${escapar(nombre)}${puesto ? ", puesto" : ""}">${dentro}${puesto ? '<span class="hc-uso">EN USO</span>' : ""}</button>`;
}

/** Todos los ids de cuchillo que se muestran en la pestaña "Cuchillos", en orden: el de siempre, los de jefe por mundo. */
export function ordenCuchillos(): { mundo: number; id: string | null }[] {
  const r: { mundo: number; id: string | null }[] = [{ mundo: 0, id: null }];
  BANCOS_JEFES.forEach((banco, m) => banco.forEach((j) => r.push({ mundo: m + 1, id: cuchilloDelJefe(j.id) })));
  return r;
}

export function abrirColeccion(
  cont: HTMLElement,
  cargar: () => Promise<DatosColeccion>,
  equipar: (id: string | null) => Promise<void>,
  cerrar: () => void,
): void {
  let datos: DatosColeccion | null = null;
  let error = false;
  let pestana: Pestana = "cuchillos";
  let mundo = 0;
  let ocupado = false;

  const tiene = (id: string | null): boolean => id === null || !!datos?.aspectos.includes(id);
  const puesto = (id: string | null): boolean => (datos?.puesto ?? null) === id;

  function dibujarBlancos(): void {
    cont.querySelectorAll<HTMLCanvasElement>("canvas[data-jefe]").forEach((c) => {
      const f = BLANCOS[c.dataset.jefe!];
      const x = c.getContext("2d");
      if (!f || !x) return;
      x.translate(c.width / 2, c.height / 2);
      f(x, 36, 0.5);
    });
  }

  function pintar(): void {
    const cuerpo = !datos
      ? `<p class="hc-aviso">${error ? "No se pudo cargar tu colección. Revisa tu conexión." : "Cargando..."}</p>`
      : pestana === "cuchillos" ? htmlCuchillos() : htmlJefes();
    const f = FONDOS[mundo]!;
    cont.style.setProperty("--hc-a", pestana === "jefes" ? f.fondo[0] : "#3a1417");
    cont.style.setProperty("--hc-b", pestana === "jefes" ? f.fondo[1] : "#12090c");
    cont.style.setProperty("--hc-acento", pestana === "jefes" ? f.acento : "#ffd166");
    cont.innerHTML = `
      <div class="hc-cab">
        <button type="button" class="hc-volver" data-hc="cerrar">‹ Volver</button>
        <div class="hc-tabs" role="tablist">
          <button type="button" role="tab" class="${pestana === "cuchillos" ? "act" : ""}" data-hc="tab" data-tab="cuchillos">Cuchillos</button>
          <button type="button" role="tab" class="${pestana === "jefes" ? "act" : ""}" data-hc="tab" data-tab="jefes">Jefes</button>
        </div>
      </div>
      <div class="hc-cuerpo">${cuerpo}</div>`;
    dibujarBlancos();
  }

  function htmlCuchillos(): string {
    const orden = ordenCuchillos();
    const ganados = orden.filter((o) => o.id !== null && tiene(o.id)).length;
    const partes: string[] = [`<p class="hc-total">Cuchillos ganados <span class="hc-chip">${ganados} / ${orden.length - 1}</span></p>`];
    // Los de la tienda que ya no se venden se muestran solo si los tiene.
    const retirados = ASPECTOS.filter((a) => a.ranura === "cuchillo" && a.retirado && tiene(a.id));
    for (let m = 0; m <= BANCOS_JEFES.length; m++) {
      const de = orden.filter((o) => o.mundo === m);
      if (de.length === 0) continue;
      const celdas = de.map((o) => htmlCuchilloColeccion(o.id, tiene(o.id), puesto(o.id), o.id ? nombreDeCuchillo(o.id) : "Cuchillo azul")).join("");
      partes.push(`<p class="hc-subtitulo">${m === 0 ? "De siempre" : `Mundo ${m}`}</p><div class="hc-grid">${celdas}</div>`);
      if (m === 0 && retirados.length > 0) partes.push(`<div class="hc-grid">${retirados.map((a) => htmlCuchilloColeccion(a.id, true, puesto(a.id), a.nombre)).join("")}</div>`);
    }
    partes.push(`<p class="hc-pista">Toca un cuchillo para ponértelo; tócalo otra vez para volver al de siempre.</p>`);
    return partes.join("");
  }

  function htmlJefes(): string {
    const banco = BANCOS_JEFES[mundo]!;
    const vistos = banco.filter((j) => datos!.jefes.includes(j.id)).length;
    const f = FONDOS[mundo]!;
    const tarjetas = banco.map((j) => {
      const visto = datos!.jefes.includes(j.id);
      const idC = cuchilloDelJefe(j.id);
      return `<div class="hc-jefe">
        <canvas width="84" height="84" data-jefe="${j.id}" class="hc-blanco${visto ? "" : " oculto"}" aria-label="${visto ? escapar(j.nombre) : "Jefe sin descubrir"}"></canvas>
        <span class="hc-nombre">${visto ? escapar(j.nombre) : "???"}</span>
        ${htmlCuchilloColeccion(idC, tiene(idC), puesto(idC), nombreDeCuchillo(idC))}
      </div>`;
    }).join("");
    const puntos = FONDOS.map((_, i) => `<button type="button" class="hc-punto${i === mundo ? " act" : ""}" data-hc="mundo" data-m="${i}" aria-label="Mundo ${i + 1}"></button>`).join("");
    return `
      <p class="hc-titulo-mundo">Jefes del mundo ${mundo + 1} <span class="hc-chip">${vistos} / ${banco.length}</span></p>
      <p class="hc-nombre-mundo">${f.nombre}</p>
      <div class="hc-pagina">
        <button type="button" class="hc-flecha" data-hc="mundo" data-m="${mundo - 1}" aria-label="Mundo anterior" ${mundo === 0 ? "disabled" : ""}>‹</button>
        <div class="hc-grid jefes">${tarjetas}</div>
        <button type="button" class="hc-flecha" data-hc="mundo" data-m="${mundo + 1}" aria-label="Mundo siguiente" ${mundo === BANCOS_JEFES.length - 1 ? "disabled" : ""}>›</button>
      </div>
      <div class="hc-puntos">${puntos}</div>
      <p class="hc-pista">Desliza para cambiar de mundo. Toca el cuchillo de un jefe para ponértelo.</p>`;
  }

  async function alternar(id: string | null): Promise<void> {
    if (!datos || ocupado || !tiene(id)) return;
    const antes = datos.puesto;
    const nuevo = puesto(id) ? null : id;
    ocupado = true;
    datos = { ...datos, puesto: nuevo };
    pintar();
    try { await equipar(nuevo); navigator.vibrate?.(15); } catch { datos = { ...datos, puesto: antes }; pintar(); }
    ocupado = false;
  }

  function irAMundo(m: number): void {
    if (m < 0 || m >= BANCOS_JEFES.length || m === mundo) return;
    mundo = m;
    pintar();
  }

  cont.onclick = (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>("[data-hc]");
    if (!b) return;
    const que = b.dataset.hc;
    if (que === "cerrar") { cont.hidden = true; cont.innerHTML = ""; cerrar(); }
    else if (que === "tab") { pestana = b.dataset.tab === "jefes" ? "jefes" : "cuchillos"; pintar(); }
    else if (que === "mundo") irAMundo(Number(b.dataset.m));
    else if (que === "equipar") void alternar(b.dataset.id ? b.dataset.id : null);
  };
  // Deslizar de lado cambia de mundo (en la pestaña de jefes).
  let x0: number | null = null, y0 = 0;
  cont.onpointerdown = (e) => { x0 = e.clientX; y0 = e.clientY; };
  cont.onpointerup = (e) => {
    if (x0 === null || pestana !== "jefes") { x0 = null; return; }
    const dx = e.clientX - x0, dy = e.clientY - y0;
    x0 = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) irAMundo(mundo + (dx < 0 ? 1 : -1));
  };

  cont.hidden = false;
  pintar();
  void cargar().then((d) => { datos = d; error = false; pintar(); }).catch(() => { error = true; pintar(); });
}
