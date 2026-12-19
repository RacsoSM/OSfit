/**
 * Carga las rutinas de Mi rutina: `docs/rutinas-mi-rutina.md` → plantillas `rutinas/mr-A1`,
 * `rutinas/mr-B10`…, con "Mostrar en Mi rutina" y sus etiquetas para la recomendación (las
 * "principales" llevan `principal`, la que más se les recomienda a las mujeres, `mujeres`, y las
 * que están hechas para una molestia, `cuida`: "Principal · rodilla" → `cuida: ["rodilla"]`).
 *
 * Uso, desde `functions/`:
 *
 *   node scripts/cargarRutinasMiRutina.mjs --prueba   # solo lee el documento y valida
 *   node scripts/cargarRutinasMiRutina.mjs            # carga
 *
 * Credencial: la misma que `cargarBancoEjercicios.mjs`. Cada plantilla se escribe completa con
 * id fijo, así que correrlo otra vez la actualiza (y a quien la sigue no: eso lo hace la app al
 * editar). Todo ejercicio tiene que existir en el banco con ese nombre exacto.
 */
import { readFileSync } from "node:fs";

const PROYECTO = "osfit-cccfe";

const OBJETIVOS = { "músculo": "musculo", fuerza: "fuerza", tonificar: "tonificar", grasa: "grasa", salud: "salud" };
const NIVELES = { principiante: "principiante", intermedio: "intermedio", avanzado: "avanzado" };
const ZONAS = { parejo: "parejo", pierna: "pierna", superior: "superior" };
const MOLESTIAS = { rodilla: "rodilla", hombro: "hombro", espalda: "espalda" };

const TODOS = ["grasa", "musculo", "fuerza", "tonificar", "salud"];
const lista = (texto, mapa) => texto.split(",").map((x) => x.trim().toLowerCase()).filter((x) => x && x !== "—")
  .map((x) => { if (!(x in mapa)) throw new Error(`Valor desconocido: ${x}`); return mapa[x]; });

/** "10 ×lado" → "10 por lado": la web ya pone "3 series × …". */
const reps = (r) => r.replace(/\s*×lado/, " por lado");

/** Cuántas rutinas trae la tabla del resumen. */
function totalDelResumen(md) {
  return md.split("\n").filter((l) => /^\| [ABC]\d+ \|/.test(l)).length;
}

export function leerRutinas(md) {
  const lineas = md.split("\n");
  const resumen = new Map();
  for (const l of lineas) {
    const m = l.match(/^\| ([ABC]\d+) \| ([^|]+) \| (\d) \| ([^|]+) \| ([^|]+) \| ([^|]+) \| (\d+) \| ([^|]+) \| ([^|]+) \|$/);
    if (m) {
      const prioridad = m[9].trim();
      const marcas = prioridad.split("·").map((x) => x.trim().toLowerCase());
      resumen.set(m[1], {
        nivel: lista(m[2], NIVELES)[0], dias: Number(m[3]),
        objetivos: m[5].trim() === "Todos" ? TODOS : lista(m[5], OBJETIVOS),
        zona: lista(m[6], ZONAS)[0], minutos: Number(m[7]), evita: lista(m[8], MOLESTIAS),
        principal: prioridad.startsWith("Principal"), mujeres: prioridad.includes("mujeres"),
        cuida: marcas.filter((x) => x in MOLESTIAS).map((x) => MOLESTIAS[x]),
      });
    }
  }
  const rutinas = [];
  let actual = null;
  let dia = null;
  let enDescripcion = false;
  for (const l of lineas) {
    const h = l.match(/^### ([ABC]\d+) · (.+?) \(\d días\)$/);
    if (h) {
      actual = { codigo: h[1], titulo: h[2], descripcion: [], dias: [] };
      rutinas.push(actual);
      dia = null;
      enDescripcion = true;
      continue;
    }
    if (!actual) continue;
    if (l.startsWith("## ") || l.startsWith("---")) { actual = null; continue; }
    if (enDescripcion) {
      if (l.trim() === "") { enDescripcion = false; continue; }
      actual.descripcion.push(l.trim());
      continue;
    }
    const d = l.match(/^\*\*Día (\d)(?: · (.+))?\*\*$/);
    if (d) {
      dia = { nombreDia: d[2] ?? `${actual.titulo} ${"ABCDEF"[Number(d[1]) - 1]}`, ejercicios: [] };
      actual.dias.push(dia);
      continue;
    }
    // Cuarta columna opcional: la marca de biserie ("b1"); los dos ejercicios van seguidos.
    const e = l.match(/^\| (.+?) \| (\d+) \| ([^|]+?)(?: \| (b\d{1,2}))? \|$/);
    if (e && dia) dia.ejercicios.push({ nombre: e[1], series: Number(e[2]), repeticiones: reps(e[3]), pesoONota: "", ...(e[4] ? { biserie: e[4] } : {}) });
  }
  return rutinas.map((r) => {
    const s = resumen.get(r.codigo);
    if (!s) throw new Error(`${r.codigo} no está en el resumen`);
    if (s.dias !== r.dias.length) throw new Error(`${r.codigo}: el resumen dice ${s.dias} días y tiene ${r.dias.length}`);
    // La primera parte ("Objetivo · Zona · Tiempo · …") ya la muestra la tarjeta; queda el resto,
    // sin el "Evita:" que es para el entrenador.
    const texto = r.descripcion.join(" ").split(" · ").slice(3).join(" · ")
      .replace(/^Evita: [^.]+\.\s*/, "").trim();
    return {
      id: `mr-${r.codigo}`,
      nombre: `${r.codigo} · ${r.titulo}`,
      dias: r.dias,
      reinicioSemanal: false,
      visibleClientes: true,
      descripcion: texto,
      etiquetas: {
        objetivos: s.objetivos, nivel: s.nivel, zona: s.zona, evita: s.evita, minutos: s.minutos,
        ...(s.principal ? { principal: true } : {}), ...(s.mujeres ? { mujeres: true } : {}),
        ...(s.cuida.length > 0 ? { cuida: s.cuida } : {}),
      },
    };
  });
}

async function main() {
  const md = readFileSync(new URL("../../docs/rutinas-mi-rutina.md", import.meta.url), "utf8");
  const rutinas = leerRutinas(md);
  const semilla = JSON.parse(readFileSync(new URL("../semilla/ejercicios.json", import.meta.url), "utf8"));
  const nombres = new Set((Array.isArray(semilla) ? semilla : Object.values(semilla)).map((x) => x.nombre));
  console.log(`${rutinas.length} rutinas, ${rutinas.reduce((n, r) => n + r.dias.reduce((m, d) => m + d.ejercicios.length, 0), 0)} ejercicios.`);
  if (rutinas.length !== totalDelResumen(md)) throw new Error("No cuadran las rutinas con el resumen");
  if (process.argv.includes("--prueba")) {
    for (const r of rutinas) console.log(r.id, r.nombre, "|", r.descripcion, "|", JSON.stringify(r.etiquetas));
    console.log(`(semilla con ${nombres.size} nombres; el banco de Firestore manda al cargar)`);
    return;
  }

  const { initializeApp, applicationDefault } = await import("firebase-admin/app");
  const { getFirestore } = await import("firebase-admin/firestore");
  initializeApp({ credential: applicationDefault(), projectId: PROYECTO });
  const db = getFirestore();
  const banco = new Set((await db.collection("ejercicios").get()).docs.map((d) => d.data().nombre));
  const faltan = rutinas.flatMap((r) => r.dias.flatMap((d) => d.ejercicios.map((e) => e.nombre)))
    .filter((n) => !banco.has(n));
  if (faltan.length > 0) throw new Error(`No están en el banco: ${[...new Set(faltan)].join(", ")}`);
  const lote = db.batch();
  for (const r of rutinas) lote.set(db.collection("rutinas").doc(r.id), r);
  await lote.commit();
  console.log("Cargadas.");
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => { console.error(e.message ?? e); process.exit(1); });
}
